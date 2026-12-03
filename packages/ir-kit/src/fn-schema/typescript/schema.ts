import path from "node:path";
import {
  type CompletedConfig,
  createFormatter,
  createParser,
  DEFAULT_CONFIG,
  type Schema,
  SchemaGenerator,
} from "ts-json-schema-generator";
import type { Project as TsMorphProject } from "ts-morph";
import type { Program } from "typescript";
import type {
  CoverageOccurrence,
  JSONSchema,
  OverloadStrategy,
  ResolvedSchemaOptions,
  ResolvedSignatureOptions,
  SignaturePair,
} from "../core/index.js";
import {
  type AliasImport,
  type AliasNote,
  renderImports,
  type SourceLocation,
} from "./aliases.js";
import {
  type DiscoveredFunction,
  type OverloadSignature,
  type ResolvedParameter,
  stripAlias,
} from "./discover.js";
import {
  detectSentinel,
  renderSentinelDeclaration,
  type TransportHint,
  WELL_KNOWN_SCHEMAS,
  WELL_KNOWN_TRANSPORT,
} from "./well-known.js";

export const VIRTUAL_DIR = "__fn_schema_virtual__";
const INPUT_PREFIX = "__In_";
const OUTPUT_NAME = "__Out__";

interface BuildContext {
  project: TsMorphProject;
  signature: ResolvedSignatureOptions;
  schema: ResolvedSchemaOptions;
  typeMappers?: Record<string, JSONSchema>;
}

export class SignatureSkipped extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SignatureSkipped";
  }
}

export function virtualDirFor(sourceFile: string): string {
  return path.join(path.dirname(sourceFile), VIRTUAL_DIR);
}

export function buildSchemas(
  fn: DiscoveredFunction,
  ctx: BuildContext,
): SignaturePair {
  if (fn.generic && ctx.signature.generics === "skip") {
    throw new SignatureSkipped(
      `Generic function "${fn.name}" skipped (set signature.generics to "erase" to coerce type parameters to unknown)`,
    );
  }
  if (fn.generic && ctx.signature.generics === "error") {
    throw new Error(`Generic function "${fn.name}" not supported`);
  }

  const overloads = pickOverloads(fn.overloads, ctx.signature.overloads);
  const skip = ctx.signature.skipParameter;
  const contextTypes = new Set(ctx.signature.contextTypes);
  const isContext = (p: ResolvedParameter): boolean =>
    p.typeName !== undefined && contextTypes.has(p.typeName);
  const keep = (p: ResolvedParameter): boolean => {
    if (isContext(p)) return false;
    if (skip && skip(p)) return false;
    return true;
  };
  const filteredOverloads: OverloadSignature[] = overloads.map((o) => ({
    parameters: o.parameters.filter(keep),
    returnAlias: o.returnAlias,
  }));

  const allNotes: AliasNote[] = filteredOverloads.flatMap((o) => [
    ...o.parameters.flatMap((p) => p.alias.notes),
    ...o.returnAlias.notes,
  ]);
  const allSources: Record<string, SourceLocation> = {};
  for (const o of filteredOverloads) {
    for (const p of o.parameters) Object.assign(allSources, p.alias.sources);
    Object.assign(allSources, o.returnAlias.sources);
  }
  const wellKnownNames = uniqueNames(allNotes, "well-known");
  const inferredDefaults: Record<string, JSONSchema> = {};
  for (const n of allNotes) {
    if (n.kind === "well-known" && n.defaultSchema) {
      inferredDefaults[n.name] = n.defaultSchema;
    }
  }
  const mappers: Record<string, JSONSchema> = {
    ...inferredDefaults,
    ...WELL_KNOWN_SCHEMAS,
    ...(ctx.typeMappers ?? {}),
  };

  const maxArity = filteredOverloads.reduce(
    (max, o) => Math.max(max, o.parameters.length),
    0,
  );

  const virtualPath = virtualFileFor(fn);
  const source = renderVirtualSource(
    filteredOverloads,
    maxArity,
    ctx.signature,
    wellKnownNames,
  );
  ctx.project.createSourceFile(virtualPath, source, { overwrite: true });

  const config = buildGeneratorConfig(virtualPath, ctx.schema);
  /** ts-morph bundles its own `typescript`; runtime shape matches but module identities differ. */
  const program = ctx.project.getProgram().compilerObject as unknown as Program;
  const parser = createParser(program, config);
  const formatter = createFormatter(config);
  const generator = new SchemaGenerator(program, parser, formatter, config);

  const definitions: Record<string, JSONSchema> = {};
  const inputSchemas: JSONSchema[] = [];
  for (let i = 0; i < maxArity; i++) {
    const raw = generator.createSchema(`${INPUT_PREFIX}${i}`);
    mergeDefinitions(definitions, raw.definitions);
    inputSchemas.push(stripWrapper(raw));
  }
  const rawOutput = generator.createSchema(OUTPUT_NAME);
  mergeDefinitions(definitions, rawOutput.definitions);
  const output = stripWrapper(rawOutput);

  const annotations: AnnotationOptions = {
    identity: ctx.schema.identity,
    transport: ctx.schema.transport,
    sourceLocations: ctx.schema.sourceLocations,
    sources: allSources,
  };

  const primary = filteredOverloads[filteredOverloads.length - 1]!;
  const paramDocs = fn.jsDoc?.params ?? {};

  for (let i = 0; i < inputSchemas.length; i++) {
    const mapped = pruneNever(
      applyTypeMappers(inputSchemas[i]!, mappers, annotations),
    ) as JSONSchema;
    const param = primary.parameters[i];
    if (param) inputSchemas[i] = annotateParameter(mapped, param, paramDocs);
    else inputSchemas[i] = mapped;
  }
  const mappedOutput = pruneNever(
    applyTypeMappers(output, mappers, annotations),
  ) as JSONSchema;
  for (const k of Object.keys(definitions)) {
    const mapped = pruneNever(
      applyTypeMappers(definitions[k]!, mappers, annotations),
    ) as JSONSchema;
    definitions[k] = annotateNamedDefinition(mapped, k, annotations);
  }

  const input: JSONSchema | JSONSchema[] = (() => {
    switch (ctx.signature.parameters) {
      case "first-only":
        return inputSchemas[0] ?? ({ type: "null" } as JSONSchema);
      case "object":
        return objectFromParams(primary.parameters, inputSchemas);
      case "array":
      default:
        return inputSchemas;
    }
  })();

  const declared = overloads[overloads.length - 1]!.parameters;
  return {
    input,
    output: mappedOutput,
    parameters: primary.parameters.map(stripAlias),
    context: declared.filter(isContext).map(stripAlias),
    definitions,
    coverage: buildCoverageReport(filteredOverloads),
  };
}

/**
 * Adds what the signature knows but the type doesn't: the `@param` text,
 * the parameter's default, and defaults from a destructuring pattern.
 */
function annotateParameter(
  schema: JSONSchema,
  param: ResolvedParameter,
  docs: Record<string, string>,
): JSONSchema {
  const out = Object.assign({}, schema) as Record<string, unknown>;
  const description = docs[param.name];
  if (description && out.description === undefined) {
    out.description = description;
  }
  if (param.default !== undefined) out.default = param.default;

  const props = out.properties as Record<string, JSONSchema> | undefined;
  if (!props) return out as JSONSchema;
  const nextProps: Record<string, JSONSchema> = {};
  for (const [key, prop] of Object.entries(props)) {
    const annotated = Object.assign({}, prop) as Record<string, unknown>;
    const fieldDoc = docs[`${param.name}.${key}`];
    if (fieldDoc && annotated.description === undefined) {
      annotated.description = fieldDoc;
    }
    const fieldDefault = param.fieldDefaults?.[key];
    if (fieldDefault !== undefined) annotated.default = fieldDefault;
    nextProps[key] = annotated as JSONSchema;
  }
  out.properties = nextProps;
  return out as JSONSchema;
}

function isNever(schema: unknown): boolean {
  if (!schema || typeof schema !== "object") return false;
  const keys = Object.keys(schema);
  if (keys.length !== 1 || keys[0] !== "not") return false;
  const not = (schema as { not: unknown }).not;
  return !!not && typeof not === "object" && Object.keys(not).length === 0;
}

/** Drops `{ not: {} }` (the generator's rendering of `undefined`) from unions; it can never match. */
function pruneNever(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(pruneNever);
  if (!schema || typeof schema !== "object") return schema;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema as Record<string, unknown>)) {
    out[k] = pruneNever(v);
  }
  for (const key of ["anyOf", "oneOf"]) {
    const branches = out[key];
    if (!Array.isArray(branches)) continue;
    const kept = branches.filter((b) => !isNever(b));
    if (kept.length === branches.length) continue;
    if (kept.length !== 1) {
      out[key] = kept;
      continue;
    }
    delete out[key];
    const only = kept[0] as Record<string, unknown>;
    const clashes = Object.keys(only).some((k) => k in out);
    if (clashes) {
      out[key] = kept;
      continue;
    }
    Object.assign(out, only);
  }
  return out;
}

interface CoverageBuckets {
  mapped: Map<string, CoverageOccurrence[]>;
  lossy: Map<string, { reason: string; occurrences: CoverageOccurrence[] }>;
  notRepresentable: Map<string, CoverageOccurrence[]>;
}

function buildCoverageReport(overloads: OverloadSignature[]) {
  const buckets: CoverageBuckets = {
    mapped: new Map(),
    lossy: new Map(),
    notRepresentable: new Map(),
  };

  const recordMapped = (name: string, occ: CoverageOccurrence) => {
    const list = buckets.mapped.get(name);
    if (list) list.push(occ);
    else buckets.mapped.set(name, [occ]);
  };
  const recordLossy = (
    name: string,
    reason: string,
    occ: CoverageOccurrence,
  ) => {
    const cur = buckets.lossy.get(name);
    if (cur) cur.occurrences.push(occ);
    else buckets.lossy.set(name, { reason, occurrences: [occ] });
  };
  const recordNotRepresentable = (name: string, occ: CoverageOccurrence) => {
    const list = buckets.notRepresentable.get(name);
    if (list) list.push(occ);
    else buckets.notRepresentable.set(name, [occ]);
  };

  const dispatch = (note: AliasNote, occ: CoverageOccurrence) => {
    if (note.kind === "well-known") recordMapped(note.name, occ);
    else if (note.kind === "lossy") recordLossy(note.name, note.reason, occ);
    else recordNotRepresentable(note.name, occ);
  };

  for (let oi = 0; oi < overloads.length; oi++) {
    const o = overloads[oi]!;
    for (let pi = 0; pi < o.parameters.length; pi++) {
      const p = o.parameters[pi]!;
      const occ: CoverageOccurrence = {
        side: "input",
        overloadIndex: oi,
        paramIndex: pi,
        paramName: p.name,
      };
      for (const n of p.alias.notes) dispatch(n, occ);
    }
    const occ: CoverageOccurrence = { side: "output", overloadIndex: oi };
    for (const n of o.returnAlias.notes) dispatch(n, occ);
  }

  return {
    mapped: [...buckets.mapped].map(([name, occurrences]) => ({
      name,
      count: occurrences.length,
      occurrences,
    })),
    lossy: [...buckets.lossy].map(([name, v]) => ({
      name,
      reason: v.reason,
      count: v.occurrences.length,
      occurrences: v.occurrences,
    })),
    notRepresentable: [...buckets.notRepresentable].map(
      ([name, occurrences]) => ({
        name,
        count: occurrences.length,
        occurrences,
      }),
    ),
  };
}

function uniqueNames(notes: AliasNote[], kind: AliasNote["kind"]): string[] {
  const seen = new Set<string>();
  for (const n of notes) if (n.kind === kind) seen.add(n.name);
  return [...seen];
}

interface AnnotationOptions {
  identity: false | string;
  transport: false | string;
  sourceLocations: false | string;
  sources: Record<string, SourceLocation>;
}

function applyTypeMappers(
  schema: unknown,
  mappers: Record<string, JSONSchema>,
  ann: AnnotationOptions,
): unknown {
  if (Array.isArray(schema)) {
    return schema.map((s) => applyTypeMappers(s, mappers, ann));
  }
  if (!schema || typeof schema !== "object") return schema;
  const sentinel = detectSentinel(schema);
  if (sentinel && mappers[sentinel]) {
    return decorateMappedNode(sentinel, mappers[sentinel]!, ann);
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema as Record<string, unknown>)) {
    out[k] = applyTypeMappers(v, mappers, ann);
  }
  return out;
}

function decorateMappedNode(
  name: string,
  base: JSONSchema,
  ann: AnnotationOptions,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  if (ann.identity) out[ann.identity] = name;
  if (ann.transport) {
    const hint: TransportHint | undefined = WELL_KNOWN_TRANSPORT[name];
    if (hint) out[ann.transport] = hint;
  }
  if (ann.sourceLocations) {
    const src = ann.sources[name];
    if (src) out[ann.sourceLocations] = formatSource(src);
  }
  return out;
}

function annotateNamedDefinition(
  schema: JSONSchema,
  name: string,
  ann: AnnotationOptions,
): JSONSchema {
  if (!ann.identity && !ann.sourceLocations) return schema;
  const out = { ...(schema as Record<string, unknown>) };
  if (ann.identity && out[ann.identity] === undefined) {
    out[ann.identity] = name;
  }
  if (ann.sourceLocations) {
    const src = ann.sources[name];
    if (src && out[ann.sourceLocations] === undefined) {
      out[ann.sourceLocations] = formatSource(src);
    }
  }
  return out as JSONSchema;
}

function formatSource(src: SourceLocation): string {
  return `${src.file}:${src.line}:${src.column}`;
}

function pickOverloads(
  overloads: OverloadSignature[],
  strategy: OverloadStrategy,
): OverloadSignature[] {
  if (overloads.length === 0) return overloads;
  switch (strategy) {
    case "first":
      return [overloads[0]!];
    case "last":
      return [overloads[overloads.length - 1]!];
    case "all":
    case "merge":
      return overloads;
  }
}

function virtualFileFor(fn: DiscoveredFunction): string {
  const dir = virtualDirFor(fn.sourceFilePath);
  const baseName = path.basename(
    fn.sourceFilePath,
    path.extname(fn.sourceFilePath),
  );
  const member =
    fn.kind === "method" && fn.className
      ? `${fn.className}_${fn.name}`
      : fn.name;
  return path.join(dir, `${baseName}_${member}.virtual.ts`);
}

function renderVirtualSource(
  overloads: OverloadSignature[],
  maxArity: number,
  signature: ResolvedSignatureOptions,
  wellKnownNames: string[],
): string {
  const allImports: AliasImport[] = overloads.flatMap((o) => [
    ...o.parameters.flatMap((p) => p.alias.imports),
    ...o.returnAlias.imports,
  ]);
  const importBlock = renderImports(allImports);

  const lines: string[] = [];
  if (importBlock) lines.push(importBlock);
  for (const name of wellKnownNames) {
    lines.push(renderSentinelDeclaration(name));
  }

  for (let i = 0; i < maxArity; i++) {
    const variants = overloads.map((o) =>
      paramExpr(o.parameters[i], signature),
    );
    lines.push(`export type ${INPUT_PREFIX}${i} = ${union(variants)};`);
  }

  const outVariants = overloads.map((o) =>
    signature.unwrapPromise
      ? `Awaited<${o.returnAlias.text}>`
      : o.returnAlias.text,
  );
  lines.push(`export type ${OUTPUT_NAME} = ${union(outVariants)};`);
  return `${lines.join("\n")}\n`;
}

function paramExpr(
  p: ResolvedParameter | undefined,
  _signature: ResolvedSignatureOptions,
): string {
  if (!p) return "undefined";
  return `(${p.alias.text})`;
}

function union(parts: string[]): string {
  const unique = Array.from(new Set(parts));
  if (unique.length === 1) return unique[0]!;
  return unique.join(" | ");
}

function buildGeneratorConfig(
  virtualPath: string,
  schema: ResolvedSchemaOptions,
): CompletedConfig {
  return {
    ...DEFAULT_CONFIG,
    path: virtualPath,
    type: "*",
    expose: schema.expose,
    topRef: schema.topRef,
    additionalProperties: schema.additionalProperties,
    encodeRefs: schema.encodeRefs,
    schemaId: "",
    jsDoc: "extended",
    sortProps: true,
    strictTuples: false,
    skipTypeCheck: true,
  } satisfies CompletedConfig;
}

function stripWrapper(schema: Schema): JSONSchema {
  const { definitions: _d, $schema: _s, ...rest } = schema;
  return rest as JSONSchema;
}

function mergeDefinitions(
  target: Record<string, JSONSchema>,
  source: Schema["definitions"],
): void {
  if (!source) return;
  for (const [k, v] of Object.entries(source)) {
    // JSON Schema allows `true`/`false` as a definition shorthand.
    if (typeof v === "boolean") {
      target[k] = v ? {} : ({ not: {} } as JSONSchema);
    } else {
      target[k] = v as JSONSchema;
    }
  }
}

function objectFromParams(
  params: ResolvedParameter[],
  schemas: JSONSchema[],
): JSONSchema {
  const properties: Record<string, JSONSchema> = {};
  const required: string[] = [];
  for (let idx = 0; idx < params.length; idx++) {
    const entry = params[idx];
    if (!entry) continue;
    const schema = schemas[idx];
    if (!schema) continue;
    properties[entry.name] = schema;
    if (!entry.optional) required.push(entry.name);
  }
  return {
    type: "object",
    properties,
    required,
    additionalProperties: false,
  };
}
