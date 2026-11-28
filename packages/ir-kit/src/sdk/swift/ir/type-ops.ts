import { synthName } from "../../../codegen/index.js";
import {
  type Schema,
  type SchemaToTypeOps,
  type UnionDecl,
  uniqueEnumEntries,
} from "../../../openapi/index.js";

import type { SwCodingKeysEntry, SwDecl, SwType } from "../ast/index.js";
import {
  swArg,
  swArray,
  swAssign,
  swAssoc,
  swCall,
  swCase,
  swDict,
  swDotCase,
  swEnum,
  swEnumCase,
  swEnumPattern,
  swExprStmt,
  swFun,
  swFunParam,
  swIdent,
  swIfLet,
  swInit,
  swInt,
  swJSONValue,
  swLet,
  swMember,
  swOptional,
  swProp,
  swRef,
  swReturn,
  swStr,
  swString,
  swStruct,
  swSwitch,
  swThrow,
  swTry,
  swTryOpt,
  swTypeRef,
  swVar,
  swVoid,
} from "../ast/index.js";
import { caseName, escapeKeyword } from "./identifiers.js";
import { typeForPrimitive } from "./type/primitive.js";
import { type PropertyName, propertyName } from "./type/property-naming.js";

function intCaseName(n: number): string {
  return n < 0 ? `_neg${Math.abs(n)}` : `_${n}`;
}

/**
 * Swift's plug into the shared `schemaToType` dispatcher. Per-target
 * choices: `Codable` conformance; `CodingKeys` rename block when any
 * property has a non-camelCase JSON key; `[String: V]` for additional-
 * properties; `enum: String, Codable` (or `: Int, Codable`) for
 * primitive-typed enums with `_<digit>` case names for ints.
 */
const container = swIdent("container");

/**
 * `oneOf` / `anyOf` as a `Codable` enum with one associated-value case
 * per branch. Decoding takes the branch the discriminator names, or else
 * the first branch that decodes.
 */
function unionEnum({
  name,
  discriminator,
  variants,
}: UnionDecl<SwType>): SwDecl {
  const cases = variants.map((v) => ({ ...v, case: caseName(v.name) }));
  const tagged = discriminator ? cases.filter((v) => v.tag !== undefined) : [];
  const decodeBranch = (type: SwType) =>
    swTry(swCall(swMember(container, "decode"), [swArg(swTypeRef(type))]));
  const byTag = tagged.length
    ? [
        swIfLet(
          "keyed",
          swTryOpt(
            swCall(swMember(swIdent("decoder"), "container"), [
              swArg(swTypeRef(swRef("CodingKeys")), "keyedBy"),
            ]),
          ),
          [
            swIfLet(
              "tag",
              swTryOpt(
                swCall(swMember(swIdent("keyed"), "decode"), [
                  swArg(swTypeRef(swRef("String"))),
                  swArg(swDotCase("tag"), "forKey"),
                ]),
              ),
              [
                swSwitch(
                  swIdent("tag"),
                  tagged.map((v) =>
                    swCase(
                      [swStr(v.tag!)],
                      [
                        swAssign(
                          swIdent("self"),
                          swCall(swDotCase(v.case), [
                            swArg(decodeBranch(v.type)),
                          ]),
                        ),
                        swReturn(),
                      ],
                    ),
                  ),
                  [],
                ),
              ],
            ),
          ],
        ),
      ]
    : [];
  return swEnum({
    name,
    conforms: ["Codable"],
    codingKeys: tagged.length
      ? [{ swiftName: "tag", jsonKey: discriminator! }]
      : undefined,
    cases: cases.map((v) => swEnumCase(v.case, undefined, [swAssoc(v.type)])),
    inits: [
      swInit({
        params: [{ name: "decoder", label: "from", type: swRef("Decoder") }],
        memberwise: false,
        throws: true,
        body: [
          swLet(
            "container",
            swTry(swCall(swMember(swIdent("decoder"), "singleValueContainer"))),
          ),
          ...byTag,
          ...cases.map((v) =>
            swIfLet(
              "value",
              swTryOpt(
                swCall(swMember(container, "decode"), [
                  swArg(swTypeRef(v.type)),
                ]),
              ),
              [
                swAssign(
                  swIdent("self"),
                  swCall(swDotCase(v.case), [swArg(swIdent("value"))]),
                ),
                swReturn(),
              ],
            ),
          ),
          swThrow(
            swCall(swMember(swIdent("DecodingError"), "dataCorruptedError"), [
              swArg(container, "in"),
              swArg(
                swStr(`${name} matches none of its branches`),
                "debugDescription",
              ),
            ]),
          ),
        ],
      }),
    ],
    funs: [
      swFun({
        name: "encode",
        params: [{ name: "encoder", label: "to", type: swRef("Encoder") }],
        returnType: swVoid,
        effects: ["throws"],
        body: [
          swVar(
            "container",
            swCall(swMember(swIdent("encoder"), "singleValueContainer")),
          ),
          swSwitch(
            swIdent("self"),
            cases.map((v) =>
              swCase(
                [swEnumPattern(v.case, ["value"])],
                [
                  swExprStmt(
                    swTry(
                      swCall(swMember(container, "encode"), [
                        swArg(swIdent("value")),
                      ]),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      }),
    ],
  });
}

export const swOps: SchemaToTypeOps<SwType, SwDecl> = {
  refType: swRef,
  arrayType: swArray,
  mapType: (value) => swDict(swString, value),
  voidType: () => swVoid,
  anyType: () => swJSONValue,
  nullableAnyType: () => swOptional(swJSONValue),
  wrapForUnionSingle: (inner, nullable) =>
    nullable ? swOptional(inner) : inner,
  unionFallback: (nullable) =>
    nullable ? swOptional(swJSONValue) : swJSONValue,
  emitUnion: (union, ctx) => ctx.emit(unionEnum(union)),
  primitiveType: typeForPrimitive,
  // Swift convention: `Owner_Property` (underscore joiner).
  synthName,
  buildStructDecl: (name, properties, ctx, dispatch) => {
    const taken = new Set<string>();
    const entries = properties.map(
      ({ jsonKey, schema: propSchema, required, propPathSegment }) => {
        const naming = distinctName(propertyName(jsonKey), taken);
        const t = dispatch(propSchema as Schema, {
          emit: ctx.emit,
          names: ctx.names,
          ownerName: name,
          propPath: [propPathSegment],
        });
        const optional = !required;
        const finalType = optional ? swOptional(t) : t;
        return { naming, type: finalType, optional };
      },
    );

    const structProps = entries.map(({ naming, type }) =>
      swProp({ name: naming.swiftName, type }),
    );

    const anyRenamed = entries.some(({ naming }) => naming.renamed);
    const codingKeys: ReadonlyArray<SwCodingKeysEntry> | undefined = anyRenamed
      ? entries.map(({ naming }) => ({
          swiftName: naming.swiftName,
          jsonKey: naming.jsonKey,
        }))
      : undefined;

    const initParams = entries.map(({ naming, type, optional }) =>
      swFunParam({
        name: naming.swiftName,
        type,
        default: optional ? "nil" : undefined,
      }),
    );

    return swStruct({
      name,
      properties: structProps,
      conforms: ["Codable"],
      codingKeys,
      inits: initParams.length > 0 ? [swInit({ params: initParams })] : [],
    });
  },
  emitStringEnum: (name, rawValues, emit) => {
    const idents = uniqueEnumEntries(rawValues, caseName);
    const cases = idents.map(({ identifier, raw }) =>
      swEnumCase(escapeKeyword(identifier), raw),
    );
    emit(
      swEnum({
        name,
        cases,
        rawType: swString,
        conforms: ["Codable"],
      }),
    );
    return swRef(name);
  },
  emitIntegerEnum: (name, rawValues, emit) => {
    const idents = uniqueEnumEntries(rawValues, intCaseName);
    const cases = idents.map(({ identifier, raw }) =>
      swEnumCase(identifier, raw),
    );
    emit(
      swEnum({
        name,
        cases,
        rawType: swInt,
        conforms: ["Codable"],
      }),
    );
    return swRef(name);
  },
};

/** Suffixes a property name already used by an earlier key of the same struct. */
function distinctName(naming: PropertyName, taken: Set<string>): PropertyName {
  const bare = naming.swiftName.replace(/`/g, "");
  let name = naming.swiftName;
  for (let n = 2; taken.has(name.replace(/`/g, "")); n++) name = `${bare}${n}`;
  taken.add(name.replace(/`/g, ""));
  return name === naming.swiftName
    ? naming
    : { ...naming, swiftName: name, renamed: true };
}
