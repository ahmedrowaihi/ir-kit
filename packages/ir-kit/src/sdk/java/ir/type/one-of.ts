import {
  type JDecl,
  type JEmitted,
  type JOneOf,
  type JType,
  jAnnotation,
  jCall,
  jIdent,
  jInterface,
  jLit,
  jMember,
  jMethod,
  jNewAnon,
  jParam,
  jRecord,
  jRef,
  jReturn,
} from "../../ast/index.js";

/**
 * Build every oneOf type emitted by `javaOps.emitUnion` as a sealed
 * interface. When the union has a discriminator and every branch is a
 * generated record, the records implement the interface and Jackson picks
 * the branch from `@JsonTypeInfo`. Otherwise every branch gets a nested `<Name>Value` wrapper record and a
 * `@JsonCreator` that decodes through the runtime `OneOf`.
 */
export function finalizeOneOfs(emitted: ReadonlyArray<JEmitted>): JEmitted[] {
  const records = new Set(
    emitted
      .filter((d) => d.kind === "record" && !d.runtime && !d.api)
      .map((d) => d.name),
  );
  const requiredKeys = new Map(
    emitted.flatMap((d) =>
      d.kind === "record" && d.requiredKeys ? [[d.name, d.requiredKeys]] : [],
    ),
  );
  const parents = new Map<string, string[]>();
  const built = emitted.map((decl): JEmitted => {
    if (decl.kind === "alias" || !decl.oneOf) return decl;
    const { name, oneOf } = decl;
    const allRecords = oneOf.variants.every((v) => {
      const cls = className(v.type);
      return cls !== undefined && records.has(cls);
    });
    if (!allRecords || oneOf.discriminator === undefined) {
      return wrapped(name, oneOf, requiredKeys);
    }
    for (const v of oneOf.variants) {
      const cls = className(v.type)!;
      parents.set(cls, [...(parents.get(cls) ?? []), name]);
    }
    return {
      ...jInterface({
        name,
        methods: [],
        permits: oneOf.variants.map((v) => className(v.type)!),
        annotations: typeInfo(oneOf.discriminator, oneOf),
      }),
      oneOf: {
        ...oneOf,
        variants: oneOf.variants.map((v) => ({ ...v, record: true })),
      },
    };
  });
  return built.map((decl) => {
    const implemented = parents.get(decl.name);
    if (decl.kind !== "record" || !implemented) return decl;
    const node = decl.node as JDecl["node"] & {
      implements?: ReadonlyArray<JType>;
    };
    return {
      ...decl,
      node: {
        ...node,
        implements: [...(node.implements ?? []), ...implemented.map(jIdent)],
      },
    } as JDecl;
  });
}

function typeInfo(discriminator: string, oneOf: JOneOf) {
  const subtypes = oneOf.variants.map((v) => {
    const cls = `${className(v.type)}.class`;
    return v.tag === undefined
      ? `@JsonSubTypes.Type(${cls})`
      : `@JsonSubTypes.Type(value = ${cls}, name = ${JSON.stringify(v.tag)})`;
  });
  const info = [
    "use = JsonTypeInfo.Id.NAME",
    "include = JsonTypeInfo.As.EXISTING_PROPERTY",
    `property = ${JSON.stringify(discriminator)}`,
    "visible = true",
  ];
  // Laid out the way google-java-format wraps a top-level annotation.
  const fits = (args: string) => `@JsonSubTypes(${args})`.length <= 100;
  const infoArgs = info.join(", ");
  const subtypeList = `{${subtypes.join(", ")}}`;
  return [
    jAnnotation("JsonTypeInfo", [
      jIdent(fits(infoArgs) ? infoArgs : `\n    ${info.join(",\n    ")}`),
    ]),
    jAnnotation("JsonSubTypes", [
      jIdent(
        fits(subtypeList) ? subtypeList : `{\n  ${subtypes.join(",\n  ")}\n}`,
      ),
    ]),
  ];
}

function wrapped(
  name: string,
  oneOf: JOneOf,
  requiredKeys: ReadonlyMap<string, ReadonlyArray<string>>,
): JDecl {
  const wrappers = oneOf.variants.map((v) => ({
    ...v,
    wrapper: `${v.name}Value`,
  }));
  const variants = wrappers.map((v) =>
    jCall(jMember(jIdent("OneOf"), "variant"), [
      jLit(v.tag ?? null),
      jCall(
        jMember(jIdent("List"), "of"),
        (requiredKeys.get(className(v.type) ?? "") ?? []).map((k) => jLit(k)),
      ),
      jNewAnon(jRef("TypeReference", [v.type])),
      jIdent(`${v.wrapper}::new`),
    ]),
  );
  const fromJson = jMethod({
    name: "fromJson",
    params: [jParam("json", jRef("JsonNode"))],
    returnType: jRef(name),
    modifiers: ["static"],
    annotations: [
      jAnnotation("JsonCreator", [
        jIdent("mode = JsonCreator.Mode.DELEGATING"),
      ]),
    ],
    body: [
      jReturn(
        jCall(jMember(jIdent("OneOf"), "decode"), [
          jIdent("json"),
          jLit(oneOf.discriminator ?? null),
          jCall(jMember(jIdent("List"), "of"), variants),
        ]),
      ),
    ],
  });
  return {
    ...jInterface({
      name,
      methods: [fromJson],
      permits: wrappers.map((v) => `${name}.${v.wrapper}`),
      types: wrappers.map((v) =>
        jRecord({
          name: v.wrapper,
          components: [jParam("value", v.type)],
          implements: [name],
          members: [
            jMethod({
              name: "value",
              params: [],
              returnType: v.type,
              modifiers: ["public"],
              annotations: [jAnnotation("JsonValue")],
              body: [jReturn(jIdent("value"))],
            }),
          ],
        }),
      ),
    }),
    oneOf,
  };
}

/** Name of a plain (non-generic) class type. */
function className(t: JType): string | undefined {
  const node = t as { kind?: string; name?: string };
  return node.kind === "Identifier" ? node.name : undefined;
}
