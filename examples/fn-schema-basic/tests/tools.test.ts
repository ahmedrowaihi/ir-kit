import path from "node:path";
import { fileURLToPath } from "node:url";
import { emit } from "@ir-kit/kit/fn-schema";
import { extract } from "@ir-kit/kit/fn-schema/typescript";
import { beforeAll, describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));
const toolsFile = path.resolve(here, "../src/tools.ts");
const tsConfig = path.resolve(here, "../tsconfig.json");

type Result = Awaited<ReturnType<typeof extract>>;

describe("fn-schema: agent tools", () => {
  let result: Result;
  beforeAll(async () => {
    result = await extract({
      files: [toolsFile],
      tsConfigPath: tsConfig,
      signature: {
        unwrapPromise: true,
        contextTypes: ["AbortSignal", "RunContext"],
      },
    });
  });

  const sig = (id: string) => {
    const s = result.signatures.find((x) => x.id === id);
    if (!s) throw new Error(`missing ${id}`);
    return s;
  };
  const tool = (name: string) => {
    const t = emit.toMCPTools(result).find((x) => x.name === name);
    if (!t) throw new Error(`missing tool ${name}`);
    return t;
  };

  it("extracts every signature without errors", () => {
    expect(result.diagnostics.filter((d) => d.severity === "error")).toEqual(
      [],
    );
    expect(result.signatures.map((s) => s.id).sort()).toEqual([
      "chunk",
      "configure",
      "embed",
      "find",
      "lookup",
      "nodes.count",
      "nodes.page",
      "rename",
      "search",
      "tag",
    ]);
  });

  it("puts @param text and defaults on parameter schemas", () => {
    expect(sig("chunk").input).toMatchObject([
      { type: "string", description: "The document body" },
      { description: "How to split", default: { strategy: "fixed" } },
    ]);
  });

  it("names destructured parameters and keeps field defaults", () => {
    const s = sig("embed");
    expect(s.parameters.map((p) => p.name)).toEqual(["arg0"]);
    expect(s.input).toMatchObject([
      {
        required: ["chunks"],
        properties: {
          chunks: { type: "array" },
          model: { type: "string", default: "text-embedding-3-small" },
        },
      },
    ]);
  });

  it("moves context parameters out of the input", () => {
    const s = sig("search");
    expect(s.parameters.map((p) => p.name)).toEqual(["query"]);
    expect(s.context.map((p) => [p.name, p.typeName])).toEqual([
      ["ctx", "RunContext"],
      ["signal", "AbortSignal"],
    ]);
    expect(s.input).toHaveLength(1);
    expect(JSON.stringify(result.definitions)).not.toContain("EventListener");
  });

  it("emits optional schemas without `not: {}` branches", () => {
    const inputs = result.signatures.map((s) => s.input);
    expect(JSON.stringify(inputs)).not.toContain('"not":{}');
  });

  it('resolves import("...") types and keeps object-member JSDoc', () => {
    const s = sig("nodes.count");
    expect(s.jsDoc?.description).toBe("Count characters in a chunk.");
    expect(s.input).toEqual([{ $ref: "#/definitions/Chunk" }]);
  });

  it("rewrites import() types nested in type arguments", () => {
    expect(tool("nodes_page").inputSchema).toMatchObject({
      required: ["items", "cursor"],
      properties: {
        items: { type: "array", items: { $ref: "#/definitions/Chunk" } },
        cursor: { type: "string" },
      },
    });
  });

  it("omits the MCP output schema when the result can be missing", () => {
    expect(tool("find").outputSchema).toBeUndefined();
  });

  it("spreads rest parameters and keeps positions after omitted ones", () => {
    const tagTool = tool("tag");
    expect(
      emit.toCallArguments(tagTool, { id: "a", labels: ["x", "y"] }),
    ).toEqual(["a", undefined, "x", "y"]);
    expect(emit.toCallArguments(tagTool, { id: "a", prefix: "p" })).toEqual([
      "a",
      "p",
    ]);
    expect(emit.toCallArguments(tagTool, { id: "a" })).toEqual(["a"]);
  });

  it("refuses tools whose input drops required parameters", async () => {
    const firstOnly = await extract({
      files: [toolsFile],
      tsConfigPath: tsConfig,
      signature: {
        parameters: "first-only",
        unwrapPromise: true,
        contextTypes: ["AbortSignal", "RunContext"],
      },
    });
    expect(() => emit.toMCPTools(firstOnly)).toThrow(/"rename".*"name"/);
  });

  it("keeps a lone defaulted object parameter omittable", () => {
    const configureTool = tool("configure");
    expect(configureTool.inputSchema).toMatchObject({
      required: [],
      properties: { options: { default: { strategy: "markdown" } } },
    });
    expect(emit.toCallArguments(configureTool, {})).toEqual([]);
  });

  it("fills context parameters at their declared position", () => {
    const lookupTool = tool("lookup");
    expect(lookupTool.inputSchema.required).toEqual(["id"]);
    expect(lookupTool._meta["ir-kit/fn-schema"].context).toEqual([
      { name: "ctx", index: 0, type: "RunContext" },
    ]);
    const ctx = { secrets: { token: "t" } };
    expect(
      emit.toCallArguments(lookupTool, { id: "doc" }, { RunContext: ctx }),
    ).toEqual([ctx, "doc"]);
    expect(
      emit.toCallArguments(
        lookupTool,
        { id: "doc" },
        { ctx: null, RunContext: ctx },
      ),
    ).toEqual([null, "doc"]);
  });

  it("emits self-contained MCP tools that map back to calls", () => {
    const chunkTool = tool("chunk");
    expect(chunkTool.description).toBe("Split a document into chunks.");
    expect(chunkTool.annotations).toEqual({ readOnlyHint: true });
    expect(chunkTool.inputSchema).toMatchObject({
      type: "object",
      required: ["text"],
      properties: {
        text: { type: "string" },
        options: { $ref: "#/definitions/ChunkOptions" },
      },
      definitions: { ChunkOptions: { type: "object" } },
    });
    expect(chunkTool.outputSchema).toBeUndefined();
    expect(
      emit.toCallArguments(chunkTool, {
        text: "doc",
        options: { strategy: "markdown" },
      }),
    ).toEqual(["doc", { strategy: "markdown" }]);

    const embedTool = tool("embed");
    expect(embedTool.inputSchema).toMatchObject({
      type: "object",
      required: ["chunks"],
      definitions: { Chunk: { type: "object" } },
    });
    expect(embedTool.outputSchema).toMatchObject({
      type: "object",
      required: ["model", "vectors"],
    });
    const chunks = [{ text: "a", index: 0 }];
    expect(emit.toCallArguments(embedTool, { chunks })).toEqual([{ chunks }]);

    expect(tool("search").inputSchema).toEqual({
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
      additionalProperties: false,
    });
    const countTool = tool("nodes_count");
    expect(countTool.inputSchema).toMatchObject({
      type: "object",
      required: ["text", "index"],
    });
    expect(emit.toCallArguments(countTool, { text: "abc", index: 0 })).toEqual([
      { text: "abc", index: 0 },
    ]);
  });
});
