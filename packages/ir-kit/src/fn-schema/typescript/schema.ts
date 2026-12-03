import type { JSONSchema7Definition, JSONSchema7Type } from "json-schema";
import type { Project as TsMorphProject } from "ts-morph";
import type {
  CoverageOccurrence,
  JSONSchema,
  OverloadStrategy,
  ResolvedSchemaOptions,
  ResolvedSignatureOptions,
  SignaturePair,
} from "../core/index.js";
import {
  type DiscoveredFunction,
  type OverloadSignature,
  type ResolvedParameter,
  stripAlias,
} from "./discover.js";
import {
  type DefinitionNames,
  type SourceLocation,
  type TypeNote,
  TypeSchemaBuilder,
} from "./type-schema.js";
import {
  type TransportHint,
  WELL_KNOWN_SCHEMAS,
  WELL_KNOWN_TRANSPORT,
} from "./well-known.js";

interface BuildContext {
  project: TsMorphProject;
  signature: ResolvedSignatureOptions;
  schema: ResolvedSchemaOptions;
  typeMappers?: Record<string, JSONSchema>;
  names: DefinitionNames;
}

export class SignatureSkipped extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SignatureSkipped";
  }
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
  const keep = (p: ResolvedParameter): boolean => !isContext(p) && !skip?.(p);
  const filteredOverloads: OverloadSignature[] = overloads.map((o) => ({
    parameters: o.parameters.filter(keep),
    resolveReturnType: o.resolveReturnType,
  }));

  const mappers: Record<string, JSONSchema> = {
    ...WELL_KNOWN_SCHEMAS,
    ...(ctx.typeMappers ?? {}),
  };
  const program = ctx.project.getProgram().compilerObject;
  const sources: Record<string, SourceLocation> = {};
  const annotations: AnnotationOptions = {
    identity: ctx.schema.identity,
    transport: ctx.schema.transport,
    sourceLocations: ctx.schema.sourceLocations,
    sources,
  };
  const builder = new TypeSchemaBuilder(program.getTypeChecker(), {
    names: ctx.names,
    expose: ctx.schema.expose,
    additionalProperties: ctx.schema.additionalProperties,
    encodeRefs: ctx.schema.encodeRefs,
    mapped: (name, fallback) => {
      const base = mappers[name] ?? fallback;
      return (
        base && (decorateMappedNode(name, base, annotations) as JSONSchema)
      );
    },
    rootDir: program.getCurrentDirectory(),
  });

  const maxArity = filteredOverloads.reduce(
    (max, o) => Math.max(max, o.parameters.length),
    0,
  );
  const checker = program.getTypeChecker();
  const built = filteredOverloads.map((o): BuiltOverload => {
    const output: TypeNote[] = [];
    const declared = o.resolveReturnType();
    const returnType = ctx.signature.unwrapPromise
      ? (checker.getAwaitedType(declared) ?? declared)
      : declared;
    return {
      parameters: o.parameters.map((p) => {
        const notes: TypeNote[] = [];
        return {
          name: p.name,
          schema: builder.schema(p.resolveType(), notes),
          notes,
        };
      }),
      output: { schema: builder.result(returnType, output), notes: output },
    };
  });
  const inputSchemas: JSONSchema[] = [];
  for (let i = 0; i < maxArity; i++) {
    inputSchemas.push(
      union(built.map((o) => o.parameters[i]?.schema ?? { not: {} })),
    );
  }
  const output = union(built.map((o) => o.output.schema));
  const definitions = builder.definitions;
  Object.assign(sources, builder.sources);

  const primary = filteredOverloads[filteredOverloads.length - 1]!;
  const paramDocs = fn.jsDoc?.params ?? {};

  for (let i = 0; i < inputSchemas.length; i++) {
    inputSchemas[i] = annotateParameter(
      inputSchemas[i]!,
      primary.parameters[i],
      paramDocs,
    );
  }
  for (const k of Object.keys(definitions)) {
    definitions[k] = annotateNamedDefinition(definitions[k]!, k, annotations);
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
    output,
    parameters: primary.parameters.map(stripAlias),
    context: declared.filter(isContext).map(stripAlias),
    definitions,
    coverage: buildCoverageReport(built),
  };
}

function annotateParameter(
  schema: JSONSchema,
  param: ResolvedParameter | undefined,
  docs: Record<string, string>,
): JSONSchema {
  if (!param) return schema;
  const out = Object.assign({}, schema);
  const description = docs[param.name];
  if (description && out.description === undefined) {
    out.description = description;
  }
  if (param.default !== undefined) out.default = param.default;
  if (!out.properties) return out;

  const properties: Record<string, JSONSchema7Definition> = {};
  for (const [key, prop] of Object.entries(out.properties)) {
    properties[key] = annotateField(
      prop,
      docs[`${param.name}.${key}`],
      param.fieldDefaults?.[key],
    );
  }
  out.properties = properties;
  return out;
}

function annotateField(
  prop: JSONSchema7Definition,
  description: string | undefined,
  fallback: JSONSchema7Type | undefined,
): JSONSchema7Definition {
  if (prop === true || prop === false) return prop;
  const out = Object.assign({}, prop);
  if (description && out.description === undefined)
    out.description = description;
  if (fallback !== undefined) out.default = fallback;
  return out;
}

interface CoverageBuckets {
  mapped: Map<string, CoverageOccurrence[]>;
  lossy: Map<string, { reason: string; occurrences: CoverageOccurrence[] }>;
  notRepresentable: Map<string, CoverageOccurrence[]>;
}

interface BuiltSlot {
  schema: JSONSchema;
  notes: TypeNote[];
}

interface BuiltOverload {
  parameters: (BuiltSlot & { name: string })[];
  output: BuiltSlot;
}

function buildCoverageReport(overloads: BuiltOverload[]) {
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

  const dispatch = (note: TypeNote, occ: CoverageOccurrence) => {
    if (note.kind === "well-known") recordMapped(note.name, occ);
    else if (note.kind === "lossy") recordLossy(note.name, note.reason, occ);
    else recordNotRepresentable(note.name, occ);
  };

  overloads.forEach((o, overloadIndex) => {
    o.parameters.forEach((p, paramIndex) => {
      const occ: CoverageOccurrence = {
        side: "input",
        overloadIndex,
        paramIndex,
        paramName: p.name,
      };
      for (const n of p.notes) dispatch(n, occ);
    });
    const occ: CoverageOccurrence = { side: "output", overloadIndex };
    for (const n of o.output.notes) dispatch(n, occ);
  });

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

interface AnnotationOptions {
  identity: false | string;
  transport: false | string;
  sourceLocations: false | string;
  sources: Record<string, SourceLocation>;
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

function union(schemas: JSONSchema[]): JSONSchema {
  const unique = new Map(schemas.map((s) => [JSON.stringify(s), s]));
  const [only, ...rest] = unique.values();
  if (!only) return { not: {} };
  return rest.length === 0 ? only : { anyOf: [only, ...rest] };
}
