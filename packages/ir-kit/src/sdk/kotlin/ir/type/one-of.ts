import type { kt } from "../../../../compilers/kotlin/index.js";

import {
  type KtDecl,
  type KtType,
  ktAnnotation,
  ktArg,
  ktCall,
  ktCallableRef,
  ktIdent,
  ktObjectDecl,
  ktRef,
  ktSealedInterface,
  ktStr,
  ktValueClass,
  ktWithSuperType,
  typeArgs,
  typeName,
} from "../../ast/index.js";
import { type SerializerAliases, serializerFor } from "../impl/serializer.js";

/**
 * Build every oneOf type emitted by `ktOps.emitUnion` as a sealed
 * interface. A branch that is a generated data class implements the
 * interface itself; any other branch gets a nested `<Name>Value`
 * wrapper. The nested `Serializer` picks the branch on decode.
 */
export function finalizeOneOfs(decls: ReadonlyArray<KtDecl>): KtDecl[] {
  const classes = new Set(
    decls
      .filter((d) => d.kind === "dataClass" && !d.runtime)
      .map((d) => d.name),
  );
  const aliases: SerializerAliases = new Map(
    decls.flatMap((d) =>
      d.kind === "typeAlias" && d.aliasOf ? [[d.name, d.aliasOf]] : [],
    ),
  );
  const parents = new Map<string, string[]>();
  const built = decls.map((decl) => {
    if (!decl.oneOf) return decl;
    const { name, oneOf } = decl;
    const members: kt.Declaration[] = [];
    const variants = oneOf.variants.map((v) => {
      const tag = v.tag === undefined ? ktIdent("null") : ktStr(v.tag);
      const serializer = ktArg(serializerFor(v.type, aliases));
      const cls = className(v.type);
      if (cls && classes.has(cls)) {
        parents.set(cls, [...(parents.get(cls) ?? []), name]);
        return ktArg(ktCall(ktIdent("oneOfVariant"), [ktArg(tag), serializer]));
      }
      const wrapper = `${v.name}Value`;
      members.push(ktValueClass(wrapper, v.type, name));
      return ktArg(
        ktCall(ktIdent("oneOfVariant"), [
          ktArg(tag),
          serializer,
          ktArg(ktCallableRef(wrapper)),
          ktArg(ktCallableRef("value", wrapper)),
        ]),
      );
    });
    members.push(
      ktObjectDecl("Serializer", ktRef("OneOfSerializer", [ktRef(name)]), [
        ktArg(ktStr(name)),
        ktArg(
          oneOf.discriminator === undefined
            ? ktIdent("null")
            : ktStr(oneOf.discriminator),
        ),
        ktArg(ktCall(ktIdent("listOf"), variants)),
      ]),
    );
    return {
      ...ktSealedInterface({
        name,
        members,
        annotations: [
          ktAnnotation(
            "Serializable",
            ktIdent(`with = ${name}.Serializer::class`),
          ),
        ],
      }),
      oneOf,
    };
  });
  return built.map((decl) =>
    decl.kind === "dataClass"
      ? (parents.get(decl.name) ?? []).reduce(ktWithSuperType, decl)
      : decl,
  );
}

/** Name of a plain (non-generic) class type. */
function className(t: KtType): string | undefined {
  const name = typeName(t);
  return name && !typeArgs(t).length ? name : undefined;
}
