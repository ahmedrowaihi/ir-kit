import path from "node:path";
import { fileURLToPath } from "node:url";
import { createProject } from "@ir-kit/kit/fn-schema";
import { extract, typescript } from "@ir-kit/kit/fn-schema/typescript";
import { beforeAll, describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));

type Result = Awaited<ReturnType<typeof extract>>;

const object = (properties: Record<string, unknown>, required?: string[]) => ({
  type: "object",
  properties,
  ...(required ? { required } : {}),
  additionalProperties: false,
});

const string = { type: "string" };
const number = { type: "number" };
const tags = { type: "array", items: string };
const nameAndAge = object({ name: string, age: number }, ["name"]);
const variants = {
  anyOf: [
    object({ kind: { type: "string", const: "a" }, n: number }, ["kind", "n"]),
    object({ kind: { type: "string", const: "b" }, s: string }, ["kind", "s"]),
  ],
};
const enumOf = (...values: string[]) => ({ type: "string", enum: values });
const radixInteger = "0[xX][\\da-fA-F]+|0[bB][01]+|0[oO][0-7]+";
const numeral = `(?:[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?|${radixInteger})`;

const cases: [string, unknown][] = [
  ["pick", object({ id: string, name: string }, ["id", "name"])],
  ["omit", object({ id: string, name: string, age: number }, ["id", "name"])],
  ["partial", object({ id: string, name: string, age: number, tags })],
  [
    "required",
    object({ id: string, name: string, age: number, tags }, [
      "id",
      "name",
      "age",
      "tags",
    ]),
  ],
  ["record", object({ a: number, b: number }, ["a", "b"])],
  ["parametersOfFunction", nameAndAge],
  ["parametersOfArrow", object({ sep: string })],
  ["parametersOfNamespace", nameAndAge],
  [
    "parametersOfOverload",
    {
      type: "array",
      items: [
        { ...number, title: "value" },
        { ...number, title: "width" },
      ],
      minItems: 2,
      maxItems: 2,
    },
  ],
  [
    "parametersWithRest",
    {
      type: "array",
      items: [{ ...string, title: "separator" }],
      minItems: 1,
      additionalItems: number,
    },
  ],
  [
    "constructorParameters",
    { anyOf: [string, number, { type: "string", format: "date-time" }] },
  ],
  ["returnType", { $ref: "#/definitions/User" }],
  ["awaitedReturnType", { $ref: "#/definitions/User" }],
  ["inferredReturnType", string],
  [
    "typeofConst",
    object(
      {
        retries: { type: "number", const: 3 },
        mode: { type: "string", const: "fast" },
      },
      ["retries", "mode"],
    ),
  ],
  ["constValues", { type: ["number", "string"], enum: [3, "fast"] }],
  ["variantsOfNamespace", variants],
  ["variantsOfObject", variants],
  ["keysOfObject", enumOf("a", "b")],
  ["template", { type: "string", pattern: "^user-[\\s\\S]*$" }],
  ["templateUnion", enumOf("get-a", "get-b", "set-a", "set-b")],
  ["uppercase", enumOf("AB", "CD")],
  ["conditionalInfer", nameAndAge],
  ["deepPartial", object({ id: string })],
  ["enumType", { $ref: "#/definitions/Color" }],
  ["keyOf", enumOf("id", "name", "tags", "age")],
  ["indexedAccess", tags],
  ["extract", enumOf("a", "b")],
  ["exclude", enumOf("name", "tags", "age")],
  [
    "namedTuple",
    {
      type: "array",
      items: [
        { ...string, title: "name" },
        { ...number, title: "age" },
      ],
      minItems: 1,
      maxItems: 2,
    },
  ],
  ["readonlyArray", tags],
  ["remappedKeys", object({ user_id: string, user_age: number }, ["user_id"])],
  ["emptyParameters", { type: "array", maxItems: 0 }],
  [
    "templateRecord",
    {
      type: "object",
      patternProperties: { "^user-[\\s\\S]*$": number },
      additionalProperties: false,
    },
  ],
  [
    "numericTemplate",
    {
      type: "string",
      pattern: `^v${numeral}$`,
    },
  ],
  [
    "bigintTemplate",
    { type: "string", pattern: `^id--?(?:\\d+|${radixInteger})$` },
  ],
  [
    "numberIndex",
    {
      type: "object",
      patternProperties: { [`^${numeral}$`]: number },
      additionalProperties: { anyOf: [string, number] },
    },
  ],
  [
    "caseKeys",
    {
      type: "object",
      patternProperties: { "^x-\\P{Ll}*$": number, "^x-\\P{Lu}*$": string },
      additionalProperties: false,
    },
  ],
  ["classInstance", { $ref: "#/definitions/Account" }],
  ["billingRequest", { $ref: "#/definitions/Request" }],
  ["searchRequest", { $ref: "#/definitions/Request_2" }],
];

describe("fn-schema-typescript: types as the checker resolves them", () => {
  let result: Result;
  beforeAll(async () => {
    result = await extract({
      files: [path.resolve(here, "../src/type-patterns/cases.ts")],
      tsConfigPath: path.resolve(here, "../tsconfig.json"),
      naming: "function-name",
    });
  });

  it("resolves every pattern without errors", () => {
    expect(result.diagnostics.filter((d) => d.severity !== "info")).toEqual([]);
    expect(result.signatures.map((s) => s.id).sort()).toEqual(
      cases.map(([id]) => id).sort(),
    );
  });

  it.each(cases)("%s", (id, expected) => {
    const signature = result.signatures.find((s) => s.id === id);
    expect(signature?.input).toEqual([expected]);
  });

  it("shares named types and enums as definitions", () => {
    expect(result.definitions.User).toEqual(
      object({ id: string, name: string, age: number, tags }, [
        "id",
        "name",
        "tags",
      ]),
    );
    expect(result.definitions.Color).toEqual(enumOf("red", "blue"));
    expect(result.definitions.Account).toEqual(
      object({ id: string, secret: string }, ["id"]),
    );
  });

  it("names same-named types from different namespaces apart", () => {
    expect(result.definitions.Request).toEqual(
      object({ amount: number }, ["amount"]),
    );
    expect(result.definitions.Request_2).toEqual(
      object({ query: string }, ["query"]),
    );
  });

  it("names definitions the same on a reused project", async () => {
    const project = createProject({
      extractors: [typescript()],
      tsConfigPath: path.resolve(here, "../tsconfig.json"),
    });
    const files = [path.resolve(here, "../src/type-patterns/cases.ts")];
    await project.extract({ files });
    const warm = await project.extract({
      files,
      include: { name: "searchRequest" },
    });
    project.dispose();
    expect(Object.keys(warm.definitions)).toEqual(["Request"]);
  });

  it("keeps parallel extractions on one project apart", async () => {
    const project = createProject({
      extractors: [typescript()],
      tsConfigPath: path.resolve(here, "../tsconfig.json"),
    });
    const files = [path.resolve(here, "../src/type-patterns/cases.ts")];
    const [a, b] = await Promise.all([
      project.extract({ files }),
      project.extract({ files }),
    ]);
    project.dispose();
    expect(b.definitions).toEqual(a.definitions);
    expect(a.definitions.Request_2).toEqual(
      object({ query: string }, ["query"]),
    );
  });
});
