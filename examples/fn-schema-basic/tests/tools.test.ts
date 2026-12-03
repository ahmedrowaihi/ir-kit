import path from "node:path";
import { fileURLToPath } from "node:url";
import { emit } from "@ir-kit/kit/fn-schema";
import { extract } from "@ir-kit/kit/fn-schema/typescript";
import { beforeAll, describe, expect, it } from "vitest";
import * as tools from "../src/tools.js";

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

  it("extracts every signature without errors", () => {
    expect(result.diagnostics.filter((d) => d.severity === "error")).toEqual(
      [],
    );
    expect(result.signatures.map((s) => s.id).sort()).toEqual([
      "chunk",
      "configure",
      "embed",
      "lookup",
      "nodes.count",
      "rename",
      "search",
      "tag",
    ]);
  });

  it("puts @param text and defaults on parameter schemas", () => {
    const [text, options] = sig("chunk").input as Record<string, unknown>[];
    expect(text).toMatchObject({
      type: "string",
      description: "The document body",
    });
    expect(options).toMatchObject({
      description: "How to split",
      default: { strategy: "fixed" },
    });
  });

  it("names destructured parameters and keeps field defaults", () => {
    const s = sig("embed");
    expect(s.parameters.map((p) => p.name)).toEqual(["arg0"]);
    const [input] = s.input as Record<string, unknown>[];
    const props = (input as { properties: Record<string, unknown> }).properties;
    expect(Object.keys(props)).toEqual(["chunks", "model"]);
    expect(props.model).toEqual({
      type: "string",
      default: "text-embedding-3-small",
    });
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
    expect(JSON.stringify(result)).not.toContain('"not":{}');
  });

  it('resolves import("...") types and keeps object-member JSDoc', () => {
    const s = sig("nodes.count");
    expect(s.jsDoc?.description).toBe("Count characters in a chunk.");
    expect(s.input).toEqual([{ $ref: "#/definitions/Chunk" }]);
  });

  it("spreads rest parameters and keeps positions after omitted ones", () => {
    const tagTool = emit.toMCPTools(result).find((t) => t.name === "tag")!;
    const call = (args: Record<string, unknown>) =>
      tools.tag(
        ...(emit.toCallArguments(tagTool, args) as Parameters<
          typeof tools.tag
        >),
      );
    expect(call({ id: "a", labels: ["x", "y"] })).toBe(":a:x:y");
    expect(call({ id: "a", prefix: "p" })).toBe("p:a");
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
    const tool = emit.toMCPTools(result).find((t) => t.name === "configure")!;
    expect(tool.inputSchema).toMatchObject({
      required: [],
      properties: { options: { default: { strategy: "markdown" } } },
    });
    const args = emit.toCallArguments(tool, {});
    expect(
      tools.configure(...(args as Parameters<typeof tools.configure>)),
    ).toBe("markdown");
  });

  it("fills context parameters at their declared position", () => {
    const lookupTool = emit
      .toMCPTools(result)
      .find((t) => t.name === "lookup")!;
    expect(lookupTool.inputSchema.required).toEqual(["id"]);
    expect(lookupTool._meta["ir-kit/fn-schema"].context).toEqual([
      { name: "ctx", index: 0, type: "RunContext" },
    ]);
    const args = emit.toCallArguments(
      lookupTool,
      { id: "doc" },
      { RunContext: { secrets: { token: "t" } } },
    );
    expect(tools.lookup(...(args as Parameters<typeof tools.lookup>))).toBe(
      "doc:t",
    );
  });

  it("emits self-contained MCP tools that round-trip to calls", async () => {
    const list = emit.toMCPTools(result);
    const byName = Object.fromEntries(list.map((t) => [t.name, t]));

    const chunkTool = byName.chunk!;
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
    const chunkArgs = emit.toCallArguments(chunkTool, {
      text: "doc",
      options: { strategy: "markdown" },
    });
    expect(
      tools.chunk(...(chunkArgs as Parameters<typeof tools.chunk>)),
    ).toEqual([{ text: "doc:markdown", index: 0 }]);

    const embedTool = byName.embed!;
    expect(embedTool.inputSchema).toMatchObject({
      type: "object",
      required: ["chunks"],
      definitions: { Chunk: { type: "object" } },
    });
    expect(embedTool.outputSchema).toMatchObject({
      type: "object",
      required: ["model", "vectors"],
    });
    const embedArgs = emit.toCallArguments(embedTool, {
      chunks: [{ text: "a", index: 0 }],
    });
    expect(
      await tools.embed(...(embedArgs as Parameters<typeof tools.embed>)),
    ).toEqual({
      model: "text-embedding-3-small",
      vectors: [[0]],
    });

    expect(byName.search!.inputSchema).toEqual({
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
      additionalProperties: false,
    });
    const countTool = byName.nodes_count!;
    expect(countTool.inputSchema).toMatchObject({
      type: "object",
      required: ["text", "index"],
    });
    expect(emit.toCallArguments(countTool, { text: "abc", index: 0 })).toEqual([
      { text: "abc", index: 0 },
    ]);
  });
});
