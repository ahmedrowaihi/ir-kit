import type {
  ExtractResult,
  JSONSchema,
  ParameterInfo,
  SignatureEntry,
} from "../types.js";

export const MCP_META_KEY = "ir-kit/fn-schema";

export interface MCPToolAnnotations {
  title?: string;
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
  /** Declared type name, e.g. `AbortSignal`. */
  type?: string;
}

export interface MCPToolCall {
  /** Signature id the tool was built from. */
  signature: string;
  /**
   * How the tool's `arguments` object maps onto the function:
   * `whole` passes it as the single exposed parameter, `named` reads one
   * property per parameter.
   */
  call: "whole" | "named";
  parameters: MCPToolParameter[];
  /** Parameters the host fills at call time; see `toCallArguments`. */
  context: MCPToolContext[];
}

/** An MCP `Tool` as listed by `tools/list`. */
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
  /** Map a signature to a tool name. Default: the id with characters outside `[A-Za-z0-9_-]` replaced by `_`. */
  name?: (sig: SignatureEntry) => string;
}

const REF_RE = /^#\/(definitions|\$defs)\/(.+)$/;
const ANNOTATION_TAGS: Record<string, keyof MCPToolAnnotations> = {
  readonly: "readOnlyHint",
  readOnly: "readOnlyHint",
  destructive: "destructiveHint",
  idempotent: "idempotentHint",
  openWorld: "openWorldHint",
};

/**
 * Turn extracted signatures into MCP tool definitions. Each schema is
 * self-contained: the root is an inline object and every definition it
 * reaches is copied alongside it.
 */
export function toMCPTools(
  result: ExtractResult,
  opts: MCPEmitOptions = {},
): MCPTool[] {
  const nameOf = opts.name ?? defaultToolName;
  return result.signatures.map((sig) => {
    const { schema, call } = toolInput(sig, result.definitions);
    const doc = sig.jsDoc;
    const tool = { name: nameOf(sig) } as MCPTool;
    const title = doc?.tags.title;
    if (typeof title === "string") tool.title = title;
    if (doc?.description) tool.description = doc.description;
    tool.inputSchema = schema;
    const output = selfContained(sig.output, result.definitions);
    if (output.type === "object") tool.outputSchema = output;
    const annotations = toolAnnotations(sig);
    if (annotations) tool.annotations = annotations;
    tool._meta = {
      [MCP_META_KEY]: {
        signature: sig.id,
        call,
        parameters: sig.parameters.map(toolParameter),
        context: sig.context.map(toolContext),
      },
    };
    return tool;
  });
}

/**
 * Map an MCP `tools/call` `arguments` object to the function's positional
 * arguments. Context parameters are taken from `context`, keyed by parameter
 * name or by type name.
 */
export function toCallArguments(
  tool: Pick<MCPTool, "_meta">,
  args: Record<string, unknown> | undefined,
  context: Record<string, unknown> = {},
): unknown[] {
  const meta = tool._meta[MCP_META_KEY];
  const input = args ?? {};
  const slots: unknown[] = [];
  let rest: unknown[] = [];
  let restIndex = -1;
  for (const c of meta.context) {
    let value = context[c.name];
    if (value === undefined && c.type) value = context[c.type];
    slots[c.index] = value;
  }
  for (const p of meta.parameters) {
    let value: unknown = input;
    if (meta.call === "named") value = input[p.name];
    if (p.rest) {
      if (Array.isArray(value)) rest = value;
      restIndex = p.index;
      continue;
    }
    slots[p.index] = value;
  }
  if (rest.length > 0) slots.length = restIndex;
  while (rest.length === 0 && slots.length > 0 && slots.at(-1) === undefined) {
    slots.pop();
  }
  const out = Array.from(slots);
  for (const value of rest) out.push(value);
  return out;
}

function toolParameter(p: ParameterInfo): MCPToolParameter {
  const out: MCPToolParameter = { name: p.name, index: p.index };
  if (p.rest) out.rest = true;
  return out;
}

function toolContext(p: ParameterInfo): MCPToolContext {
  const out: MCPToolContext = { name: p.name, index: p.index };
  if (p.typeName) out.type = p.typeName;
  return out;
}

function defaultToolName(sig: SignatureEntry): string {
  return sig.id.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64);
}

function toolAnnotations(sig: SignatureEntry): MCPToolAnnotations | undefined {
  const tags = sig.jsDoc?.tags ?? {};
  const out: MCPToolAnnotations = {};
  let found = false;
  for (const [tag, key] of Object.entries(ANNOTATION_TAGS)) {
    const value = tags[tag];
    if (value === undefined) continue;
    (out as Record<string, boolean>)[key] = value !== "false";
    found = true;
  }
  if (!found) return undefined;
  return out;
}

function toolInput(
  sig: SignatureEntry,
  definitions: Record<string, JSONSchema>,
): { schema: JSONSchema; call: MCPToolCall["call"] } {
  const params = sig.parameters;
  const schemas = parameterSchemas(sig);
  const uncovered = params
    .slice(schemas.length)
    .filter((p) => !p.optional && !p.rest);
  if (uncovered.length > 0) {
    throw new Error(
      `Cannot build an MCP tool for "${sig.id}": its input has no schema for ${uncovered.map((p) => `"${p.name}"`).join(", ")}. Extract with signature.parameters "array" or "object".`,
    );
  }
  if (schemas.length === 1 && params.length === 1) {
    const only = selfContained(schemas[0]!, definitions);
    if (only.type === "object" && !params[0]?.rest && !params[0]?.optional) {
      return { schema: only, call: "whole" };
    }
  }
  const properties: Record<string, JSONSchema> = {};
  const required: string[] = [];
  for (let i = 0; i < params.length; i++) {
    const param = params[i]!;
    const schema = schemas[i];
    if (!schema) continue;
    properties[param.name] = schema;
    if (!param.optional && !param.rest) required.push(param.name);
  }
  const wrapped: JSONSchema = {
    type: "object",
    properties,
    required,
    additionalProperties: false,
  };
  return { schema: selfContained(wrapped, definitions), call: "named" };
}

/** One schema per parameter, whichever `parameters` strategy produced `input`. */
function parameterSchemas(sig: SignatureEntry): JSONSchema[] {
  if (Array.isArray(sig.input)) return sig.input;
  const names = sig.parameters.map((p) => p.name);
  const props = sig.input.properties;
  if (props && names.length > 0) {
    const keys = Object.keys(props);
    const byName =
      keys.length === names.length && names.every((n) => n in props);
    if (byName) return names.map((n) => props[n] as JSONSchema);
  }
  return [sig.input];
}

/** Inline a root `$ref` and attach every definition the schema reaches. */
function selfContained(
  schema: JSONSchema,
  definitions: Record<string, JSONSchema>,
): JSONSchema {
  const root = inlineRootRef(schema, definitions);
  const reached: Record<string, Record<string, JSONSchema>> = {};
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (!node || typeof node !== "object") return;
    const ref = (node as { $ref?: unknown }).$ref;
    if (typeof ref === "string") {
      const match = REF_RE.exec(ref);
      if (match) {
        const bucket = match[1]!;
        const key = decodeURIComponent(match[2]!);
        reached[bucket] ??= {};
        const target = definitions[key];
        if (target && !(key in reached[bucket]!)) {
          reached[bucket]![key] = target;
          visit(target);
        }
      }
    }
    for (const value of Object.values(node)) visit(value);
  };
  visit(root);
  const out = Object.assign({}, root) as Record<string, unknown>;
  for (const [bucket, defs] of Object.entries(reached)) {
    if (Object.keys(defs).length > 0) out[bucket] = defs;
  }
  return out as JSONSchema;
}

function inlineRootRef(
  schema: JSONSchema,
  definitions: Record<string, JSONSchema>,
): JSONSchema {
  let current = schema;
  const seen = new Set<string>();
  while (typeof current.$ref === "string") {
    const match = REF_RE.exec(current.$ref);
    if (!match) break;
    const key = decodeURIComponent(match[2]!);
    const target = definitions[key];
    if (!target || seen.has(key)) break;
    seen.add(key);
    const merged = Object.assign({}, target, current) as Record<
      string,
      unknown
    >;
    delete merged.$ref;
    current = merged as JSONSchema;
  }
  return current;
}
