import path from "node:path";
import { fileURLToPath } from "node:url";
import { extract } from "@ir-kit/kit/fn-schema/typescript";
import { describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));

describe("fn-schema-typescript: variants from a namespace import", () => {
  it("derives one branch per export of the namespace, with its options", async () => {
    const result = await extract({
      files: [path.resolve(here, "../src/variants/embed.ts")],
      tsConfigPath: path.resolve(here, "../tsconfig.json"),
      naming: "function-name",
    });
    expect(result.diagnostics).toEqual([]);

    const describe = result.signatures.find((s) => s.id === "describe");
    expect(describe?.input).toEqual([
      {
        $ref: "#/definitions/EmbeddingModel",
        description: "which model to embed with",
      },
    ]);
    const variants = result.definitions["Variants<typeof-src/variants/models>"];
    expect(variants?.anyOf).toEqual([
      {
        type: "object",
        additionalProperties: false,
        properties: {
          model: {
            type: "string",
            enum: ["text-embedding-3-small", "text-embedding-3-large"],
            description: "The embedding model.",
          },
          baseURL: {
            type: "string",
            description: "An OpenAI-compatible endpoint.",
          },
          kind: { type: "string", const: "openai" },
        },
        required: ["kind", "model"],
      },
      {
        type: "object",
        additionalProperties: false,
        properties: {
          model: {
            type: "string",
            description: "The model pulled into Ollama.",
          },
          host: { type: "string" },
          kind: { type: "string", const: "ollama" },
        },
        required: ["kind", "model"],
      },
      {
        type: "object",
        additionalProperties: false,
        properties: {
          dimensions: { type: "number" },
          kind: { type: "string", const: "hashing" },
        },
        required: ["kind"],
      },
    ]);
  });

  it("reads Parameters of a function reached through the namespace", async () => {
    const result = await extract({
      files: [path.resolve(here, "../src/variants/embed.ts")],
      tsConfigPath: path.resolve(here, "../tsconfig.json"),
      naming: "function-name",
    });
    const options = result.signatures.find((s) => s.id === "ollamaOptions");
    expect(options?.input).toEqual([
      {
        type: "object",
        properties: {
          model: {
            type: "string",
            description: "The model pulled into Ollama.",
          },
          host: { type: "string" },
        },
        required: ["model"],
        additionalProperties: false,
        description: "Ollama options",
      },
    ]);
  });
});
