import type { JSONSchema7Definition } from "json-schema";
import type {
  ExtractResult,
  JSONSchema,
  ParameterInfo,
  SignatureEntry,
} from "../types.js";

export const MCP_META_KEY = "ir-kit/fn-schema";

export interface MCPToolAnnotations {
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
}

export interface MCPToolParameter {
  name: string;
  /** Position in the function's declared parameter list. */
  index: number;
  rest?: true;
}

export interface MCPToolContext {
  name: string;
  index: number;
  type?: string;
}

export interface MCPToolCall {
  signature: string;
  /** `whole`: the arguments object is the one parameter. `named`: one property per parameter. */
  call: "whole" | "named";
  parameters: MCPToolParameter[];
  context: MCPToolContext[];
}

export interface MCPTool {
  name: string;
  title?: string;
  description?: string;
  inputSchema: JSONSchema;
  outputSchema?: JSONSchema;
  annotations?: MCPToolAnnotations;
  _meta: { [MCP_META_KEY]: MCPToolCall };
}

export interface MCPEmitOptions {
  /** Default: the id with characters outside `[A-Za-z0-9_-]` replaced by `_`. */
  name?: (sig: SignatureEntry) => string;
}

interface ToolInput {
  schema: JSONSchema;
  call: MCPToolCall["call"];
}

const REF_RE = /"\$ref":"#\/(definitions|\$defs)\/([^"]+)"/g;

/**
 * MCP `tools/list` entries. Schemas are self-contained: the root is inlined
 * and every definition it reaches is copied in.
 */
export function toMCPTools(
  result: ExtractResult,
  opts: MCPEmitOptions = {},
): MCPTool[] {
  const nameOf = opts.name ?? defaultToolName;
  return result.signatures.map((sig) => {
    const input = toolInput(sig, result.definitions);
    const output = selfContained(sig.output, result.definitions);
    return {
      name: nameOf(sig),
      title: stringTag(sig.jsDoc?.tags.title),
      description: sig.jsDoc?.description,
      inputSchema: input.schema,
      outputSchema: output.type === "object" ? output : undefined,
      annotations: toolAnnotations(sig),
      _meta: {
        [MCP_META_KEY]: {
          signature: sig.id,
          call: input.call,
          parameters: sig.parameters.map(toolParameter),
          context: sig.context.map(toolContext),
        },
      },
    };
  });
}

/**
 * The function's positional arguments for a `tools/call`. Context parameters
 * come from `context`, keyed by parameter name or type name.
 */
export function toCallArguments(
  tool: Pick<MCPTool, "_meta">,
  args: Record<string, unknown> = {},
  context: Record<string, unknown> = {},
): unknown[] {
  const meta = tool._meta[MCP_META_KEY];
  const slots: unknown[] = [];
  for (const c of meta.context) {
    if (c.name in context) slots[c.index] = context[c.name];
    else if (c.type !== undefined) slots[c.index] = context[c.type];
  }
  let rest: unknown[] = [];
  for (const p of meta.parameters) {
    const value = meta.call === "whole" ? args : args[p.name];
    if (!p.rest) {
      slots[p.index] = value;
      continue;
    }
    if (Array.isArray(value) && value.length > 0) {
      slots.length = p.index;
      rest = value;
    }
  }
  while (rest.length === 0 && slots.length > 0 && slots.at(-1) === undefined) {
    slots.pop();
  }
  return Array.from(slots).concat(rest);
}

function defaultToolName(sig: SignatureEntry): string {
  return sig.id.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64);
}

function stringTag(value: string | true | undefined): string | undefined {
  if (typeof value === "string") return value;
  return undefined;
}

function flagTag(value: string | true | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  return value !== "false";
}

function toolAnnotations(sig: SignatureEntry): MCPToolAnnotations | undefined {
  const tags = sig.jsDoc?.tags ?? {};
  const annotations: MCPToolAnnotations = {
    readOnlyHint: flagTag(tags.readonly ?? tags.readOnly),
    destructiveHint: flagTag(tags.destructive),
    idempotentHint: flagTag(tags.idempotent),
    openWorldHint: flagTag(tags.openWorld),
  };
  if (Object.values(annotations).every((v) => v === undefined))
    return undefined;
  return annotations;
}

function toolParameter(p: ParameterInfo): MCPToolParameter {
  if (p.rest) return { name: p.name, index: p.index, rest: true };
  return { name: p.name, index: p.index };
}

function toolContext(p: ParameterInfo): MCPToolContext {
  return { name: p.name, index: p.index, type: p.typeName };
}

function toolInput(
  sig: SignatureEntry,
  definitions: Record<string, JSONSchema>,
): ToolInput {
  const schemas = parameterSchemas(sig);
  const uncovered = sig.parameters
    .slice(schemas.length)
    .filter((p) => !p.optional && !p.rest);
  if (uncovered.length > 0) {
    const names = uncovered.map((p) => `"${p.name}"`).join(", ");
    throw new Error(
      `Cannot build an MCP tool for "${sig.id}": its input has no schema for ${names}. Extract with signature.parameters "array" or "object".`,
    );
  }
  const [only] = sig.parameters;
  if (
    only &&
    sig.parameters.length === 1 &&
    schemas[0] &&
    !only.rest &&
    !only.optional
  ) {
    const whole = selfContained(schemas[0], definitions);
    if (whole.type === "object") return { schema: whole, call: "whole" };
  }
  const properties: Record<string, JSONSchema> = {};
  const required: string[] = [];
  sig.parameters.forEach((param, i) => {
    const schema = schemas[i];
    if (!schema) return;
    properties[param.name] = schema;
    if (!param.optional && !param.rest) required.push(param.name);
  });
  const wrapped: JSONSchema = {
    type: "object",
    properties,
    required,
    additionalProperties: false,
  };
  return { schema: selfContained(wrapped, definitions), call: "named" };
}

function parameterSchemas(sig: SignatureEntry): JSONSchema[] {
  if (Array.isArray(sig.input)) return sig.input;
  const props = sig.input.properties ?? {};
  const named: JSONSchema[] = [];
  for (const p of sig.parameters) {
    const schema = props[p.name];
    if (schema === undefined || schema === true || schema === false)
      return [sig.input];
    named.push(schema);
  }
  if (named.length === 0 || named.length !== Object.keys(props).length)
    return [sig.input];
  return named;
}

function selfContained(
  schema: JSONSchema,
  definitions: Record<string, JSONSchema>,
): JSONSchema {
  const root = inlineRootRef(schema, definitions);
  const reached: Record<string, Record<string, JSONSchema7Definition>> = {};
  if (root.definitions)
    reached.definitions = Object.assign({}, root.definitions);
  if (root.$defs) reached.$defs = Object.assign({}, root.$defs);
  const pending = [root];
  for (let node = pending.pop(); node; node = pending.pop()) {
    for (const [, bucket = "definitions", encoded = ""] of JSON.stringify(
      node,
    ).matchAll(REF_RE)) {
      const key = decodeURIComponent(encoded);
      const target = definitions[key];
      const defs = reached[bucket] ?? {};
      reached[bucket] = defs;
      if (!target || key in defs) continue;
      defs[key] = target;
      pending.push(target);
    }
  }
  return Object.assign({}, root, reached);
}

function inlineRootRef(
  schema: JSONSchema,
  definitions: Record<string, JSONSchema>,
): JSONSchema {
  const [, , encoded] =
    /^#\/(definitions|\$defs)\/(.+)$/.exec(schema.$ref ?? "") ?? [];
  const target = encoded && definitions[decodeURIComponent(encoded)];
  if (!target) return schema;
  const merged = Object.assign({}, target, schema);
  delete merged.$ref;
  return merged;
}
