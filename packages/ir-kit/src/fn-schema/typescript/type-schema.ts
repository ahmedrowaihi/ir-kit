import path from "node:path";
import type { JSONSchema7Definition } from "json-schema";
import { ts } from "ts-morph";
import type { JSONSchema } from "../core/index.js";
import { LOSSY_REASONS, WELL_KNOWN_NAMES } from "./well-known.js";

export type TypeNote =
  | { kind: "well-known"; name: string; defaultSchema?: JSONSchema }
  | { kind: "not-representable"; name: string }
  | { kind: "lossy"; name: string; reason: string };

export interface SourceLocation {
  file: string;
  line: number;
  column: number;
}

export interface TypeSchemaOptions {
  /** Shared across a run so one type keeps one name and distinct types never share one. */
  names: DefinitionNames;
  expose: "all" | "export" | "none";
  additionalProperties: boolean;
  encodeRefs: boolean;
  /** Schema for a mapped type name, or undefined when the name has no mapper and no fallback. */
  mapped: (name: string, fallback?: JSONSchema) => JSONSchema | undefined;
  /** Root for relative source paths in definition locations. */
  rootDir: string;
}

const PRIMITIVE =
  ts.TypeFlags.StringLike |
  ts.TypeFlags.NumberLike |
  ts.TypeFlags.BooleanLike |
  ts.TypeFlags.BigIntLike;

const BRAND_KEYS = new Set(["__brand", "_brand", "brand", "kind"]);

const KEYWORD_TAGS = new Set([
  "title",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minLength",
  "maxLength",
  "pattern",
  "format",
  "minItems",
  "maxItems",
  "uniqueItems",
  "minProperties",
  "maxProperties",
  "default",
  "examples",
  "deprecated",
  "readOnly",
  "writeOnly",
  "contentMediaType",
  "contentEncoding",
  "$comment",
]);

/**
 * JSON Schema from the checker's resolved types: aliases, mapped, conditional
 * and `typeof` types arrive already evaluated, so each case below handles one
 * kind of resolved type. Named user types become shared definitions.
 */
export class TypeSchemaBuilder {
  readonly definitions: Record<string, JSONSchema> = {};
  readonly sources: Record<string, SourceLocation> = {};
  private readonly emitted = new Set<ts.Type>();
  private readonly visiting = new Set<ts.Type>();

  constructor(
    private readonly checker: ts.TypeChecker,
    private readonly options: TypeSchemaOptions,
  ) {}

  /** Notes cover `type` itself; types inside shared definitions are not repeated per use. */
  schema(type: ts.Type, notes: TypeNote[]): JSONSchema {
    return this.visit(type, notes, false);
  }

  /** Like {@link schema}, but a result that can be `undefined` stays optional. */
  result(type: ts.Type, notes: TypeNote[]): JSONSchema {
    const schema = this.visit(type, notes, false);
    const missing = (type.isUnion() ? type.types : [type]).some(
      (t) => t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Void),
    );
    return missing && !("not" in schema)
      ? { anyOf: [schema, { not: {} }] }
      : schema;
  }

  private visit(type: ts.Type, notes: TypeNote[], inner: boolean): JSONSchema {
    const flags = type.flags;
    if (flags & ts.TypeFlags.ESSymbolLike) {
      notes.push({ kind: "not-representable", name: "symbol" });
      return {};
    }
    if (
      flags &
      (ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.TypeParameter)
    )
      return {};
    if (flags & ts.TypeFlags.Never) return { not: {} };

    const mapped = this.mappedName(type);
    if (mapped) return this.mappedSchema(mapped, notes);
    const brand = this.brand(type);
    if (brand) {
      const base = this.visit(brand.base, [], true);
      notes.push({ kind: "well-known", name: brand.name, defaultSchema: base });
      return this.options.mapped(brand.name, base) ?? base;
    }

    if (!inner) {
      const name = this.definitionName(type);
      if (name) return this.reference(type, name);
    }

    if (type.isUnion()) return this.union(type, notes);
    if (flags & ts.TypeFlags.Null) return { type: "null" };
    if (flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Void))
      return { not: {} };
    if (type.isStringLiteral()) return { type: "string", const: type.value };
    if (type.isNumberLiteral()) return { type: "number", const: type.value };
    if (flags & ts.TypeFlags.BooleanLiteral) {
      return {
        type: "boolean",
        const: this.checker.typeToString(type) === "true",
      };
    }
    if (flags & ts.TypeFlags.BigIntLike)
      return this.mappedSchema("bigint", notes);
    if (flags & ts.TypeFlags.String) return { type: "string" };
    if (flags & ts.TypeFlags.StringMapping) {
      return { type: "string", pattern: `^${holePattern(type)}$` };
    }
    if (flags & ts.TypeFlags.TemplateLiteral)
      return this.template(type as ts.TemplateLiteralType);
    if (flags & ts.TypeFlags.Number) return { type: "number" };
    if (flags & ts.TypeFlags.Boolean) return { type: "boolean" };
    if (flags & ts.TypeFlags.NonPrimitive) return { type: "object" };

    if (this.visiting.has(type)) return {};
    this.visiting.add(type);
    try {
      return this.structure(type, notes);
    } finally {
      this.visiting.delete(type);
    }
  }

  private structure(type: ts.Type, notes: TypeNote[]): JSONSchema {
    const json = this.toJSON(type);
    if (json) return this.visit(json, notes, false);
    if (this.checker.isTupleType(type))
      return this.tuple(type as ts.TupleTypeReference, notes);
    if (this.checker.isArrayType(type)) {
      const [item] = this.checker.getTypeArguments(type as ts.TypeReference);
      return {
        type: "array",
        items: item ? this.visit(item, notes, false) : {},
      };
    }
    const native = this.native(type, notes);
    if (native) return native;
    if (type.isIntersection() && !type.types.every(isObjectLike)) {
      return { allOf: type.types.map((t) => this.visit(t, notes, false)) };
    }
    return this.object(type, notes);
  }

  private union(type: ts.UnionType, notes: TypeNote[]): JSONSchema {
    const members = type.types.filter(
      (t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Void)),
    );
    const booleans = members.filter(
      (t) => t.flags & ts.TypeFlags.BooleanLiteral,
    );
    const rest = members.filter(
      (t) => !(t.flags & ts.TypeFlags.BooleanLiteral),
    );
    const schemas = rest.map((t) => this.visit(t, notes, false));
    if (booleans.length === 2) schemas.push({ type: "boolean" });
    else if (booleans[0]) schemas.push(this.visit(booleans[0], notes, false));
    const [only, ...others] = schemas;
    if (only && others.length === 0) return only;
    return literalUnion(schemas) ?? { anyOf: schemas };
  }

  private object(type: ts.Type, notes: TypeNote[]): JSONSchema {
    const properties: Record<string, JSONSchema7Definition> = {};
    const required: string[] = [];
    for (const prop of this.checker.getPropertiesOfType(type)) {
      if (isPrivateName(prop)) continue;
      const propType = this.checker.getTypeOfSymbol(prop);
      if (isCallable(this.checker.getNonNullableType(propType))) continue;
      const schema = this.visit(propType, notes, false);
      properties[prop.name] = this.withDocs(schema, prop);
      // Private and protected fields are still own properties that serialization carries.
      if (!(prop.flags & ts.SymbolFlags.Optional) && isPublic(prop)) {
        required.push(prop.name);
      }
    }
    const out: JSONSchema = { type: "object", properties };
    if (required.length > 0) out.required = required;
    const patterns: Record<string, JSONSchema7Definition> = {};
    let rest: JSONSchema | undefined;
    for (const info of this.checker.getIndexInfosOfType(type)) {
      const pattern = keyPattern(info.keyType);
      if (pattern) {
        patterns[`^${pattern}$`] = this.visit(info.type, notes, false);
      } else if (info.keyType.flags & ts.TypeFlags.String) {
        rest = this.visit(info.type, notes, false);
      }
    }
    if (Object.keys(patterns).length > 0) out.patternProperties = patterns;
    if (rest) out.additionalProperties = rest;
    else if (!this.options.additionalProperties) {
      out.additionalProperties = false;
    }
    if (
      Object.keys(properties).length === 0 &&
      (rest || out.patternProperties)
    ) {
      delete out.properties;
    }
    return out;
  }

  private tuple(type: ts.TupleTypeReference, notes: TypeNote[]): JSONSchema {
    const target = type.target;
    const elements = this.checker.getTypeArguments(type);
    const labels = target.labeledElementDeclarations;
    const items: JSONSchema[] = [];
    let minItems = 0;
    let additional: JSONSchema | undefined;
    elements.forEach((element, i) => {
      const flag = target.elementFlags[i] ?? ts.ElementFlags.Required;
      if (flag & ts.ElementFlags.Variable) {
        additional = this.visit(element, notes, false);
        if (flag & ts.ElementFlags.Variadic) {
          const [item] = this.checker.getTypeArguments(
            element as ts.TypeReference,
          );
          additional = item ? this.visit(item, notes, false) : {};
        }
        return;
      }
      const schema = this.visit(element, notes, false);
      const label = labels?.[i]?.name.getText();
      items.push(label ? { ...schema, title: label } : schema);
      if (flag & ts.ElementFlags.Required) minItems = i + 1;
    });
    if (items.length === 0) {
      return additional
        ? { type: "array", items: additional }
        : { type: "array", maxItems: 0 };
    }
    const out: JSONSchema = { type: "array", items, minItems };
    if (additional) out.additionalItems = additional;
    else out.maxItems = items.length;
    return out;
  }

  private template(type: ts.TemplateLiteralType): JSONSchema {
    return { type: "string", pattern: `^${templatePattern(type)}$` };
  }

  private native(type: ts.Type, notes: TypeNote[]): JSONSchema | undefined {
    const symbol = type.getSymbol();
    if (!symbol || !this.fromLibrary(symbol)) return undefined;
    const args =
      (type.flags & ts.TypeFlags.Object) !== 0
        ? this.checker.getTypeArguments(type as ts.TypeReference)
        : [];
    switch (symbol.name) {
      case "Set":
      case "ReadonlySet":
        return {
          type: "array",
          uniqueItems: true,
          items: args[0] ? this.visit(args[0], notes, false) : {},
        };
      case "Map":
      case "ReadonlyMap":
        return {
          type: "object",
          additionalProperties: args[1]
            ? this.visit(args[1], notes, false)
            : {},
        };
      case "Promise":
        return args[0] ? this.visit(args[0], notes, false) : {};
      default:
        return undefined;
    }
  }

  private reference(type: ts.Type, name: string): JSONSchema {
    const ref = {
      $ref: `#/definitions/${this.options.encodeRefs ? encodeURIComponent(name) : name}`,
    };
    if (this.emitted.has(type)) return ref;
    this.emitted.add(type);
    const symbol = type.aliasSymbol ?? type.getSymbol();
    const body = this.isEnum(type)
      ? this.enumSchema(type)
      : this.visit(type, [], true);
    this.definitions[name] = symbol ? this.withDocs(body, symbol) : body;
    const location = symbol && this.location(symbol);
    if (location) this.sources[name] = location;
    return ref;
  }

  private definitionName(type: ts.Type): string | undefined {
    if (this.options.expose === "none") return undefined;
    const alias = type.aliasSymbol;
    const symbol =
      alias ??
      (isNamedObject(type) || this.isEnum(type) ? type.getSymbol() : undefined);
    if (!symbol || symbol.name.startsWith("__") || this.fromLibrary(symbol))
      return undefined;
    if (this.options.expose === "export" && !isExported(symbol))
      return undefined;
    const known = this.options.names.get(type);
    if (known) return known;
    const args = alias
      ? (type.aliasTypeArguments ?? [])
      : type.flags & ts.TypeFlags.Object &&
          (type as ts.ObjectType).objectFlags & ts.ObjectFlags.Reference
        ? this.checker.getTypeArguments(type as ts.TypeReference)
        : [];
    const base =
      args.length > 0
        ? `${symbol.name}<${args.map((a) => this.checker.typeToString(a)).join(", ")}>`
        : symbol.name;
    return this.options.names.claim(type, base);
  }

  private isEnum(type: ts.Type): boolean {
    return (
      (type.flags & ts.TypeFlags.EnumLike) !== 0 ||
      (type.isUnion() &&
        type.types.every((t) => t.flags & ts.TypeFlags.EnumLiteral))
    );
  }

  private enumSchema(type: ts.Type): JSONSchema {
    const members = type.isUnion() ? type.types : [type];
    const values = members.flatMap((t) =>
      t.isLiteral() && typeof t.value !== "object" ? [t.value] : [],
    );
    return (
      literalUnion(
        values.map(
          (v): JSONSchema =>
            typeof v === "string"
              ? { type: "string", const: v }
              : { type: "number", const: v },
        ),
      ) ?? {}
    );
  }

  private mappedName(type: ts.Type): string | undefined {
    const alias = type.aliasSymbol?.name;
    if (alias && this.options.mapped(alias)) return alias;
    const symbol = type.getSymbol();
    if (symbol && WELL_KNOWN_NAMES.has(symbol.name) && this.fromLibrary(symbol))
      return symbol.name;
    if (
      symbol &&
      this.options.mapped(symbol.name) &&
      !WELL_KNOWN_NAMES.has(symbol.name)
    )
      return symbol.name;
    return undefined;
  }

  private mappedSchema(name: string, notes: TypeNote[]): JSONSchema {
    const reason = LOSSY_REASONS[name];
    notes.push(
      reason ? { kind: "lossy", name, reason } : { kind: "well-known", name },
    );
    return this.options.mapped(name) ?? {};
  }

  private brand(type: ts.Type): { name: string; base: ts.Type } | undefined {
    if (!type.isIntersection()) return undefined;
    const base = type.types.find((t) => t.flags & PRIMITIVE);
    if (!base) return undefined;
    for (const t of type.types) {
      if (t === base) continue;
      for (const prop of this.checker.getPropertiesOfType(t)) {
        if (!BRAND_KEYS.has(prop.name)) continue;
        const value = this.checker.getTypeOfSymbol(prop);
        if (value.isStringLiteral()) return { name: value.value, base };
      }
    }
    return undefined;
  }

  private toJSON(type: ts.Type): ts.Type | undefined {
    const method = type.getProperty("toJSON");
    if (!method) return undefined;
    const [signature] = this.checker
      .getTypeOfSymbol(method)
      .getCallSignatures();
    return signature?.getReturnType();
  }

  private withDocs(schema: JSONSchema, symbol: ts.Symbol): JSONSchema {
    const out: Record<string, unknown> = { ...schema };
    const description = ts
      .displayPartsToString(symbol.getDocumentationComment(this.checker))
      .trim();
    if (description && out.description === undefined)
      out.description = description;
    for (const tag of symbol.getJsDocTags(this.checker)) {
      if (!KEYWORD_TAGS.has(tag.name)) continue;
      const text = ts.displayPartsToString(tag.text).trim();
      out[tag.name] = text === "" ? true : parseTagValue(text);
    }
    return out as JSONSchema;
  }

  private fromLibrary(symbol: ts.Symbol): boolean {
    const decl = symbol.declarations?.[0];
    if (!decl) return false;
    const file = decl.getSourceFile();
    return (
      file.isDeclarationFile &&
      (file.hasNoDefaultLib || file.fileName.includes("/node_modules/"))
    );
  }

  private location(symbol: ts.Symbol): SourceLocation | undefined {
    const decl = symbol.declarations?.[0];
    if (!decl) return undefined;
    const file = decl.getSourceFile();
    const { line, character } = file.getLineAndCharacterOfPosition(
      decl.getStart(),
    );
    return {
      file: path.relative(this.options.rootDir, file.fileName),
      line: line + 1,
      column: character + 1,
    };
  }
}

/** Definition names for resolved types, unique within one extraction run. */
export class DefinitionNames {
  private readonly byType = new Map<ts.Type, string>();
  private readonly taken = new Set<string>();

  get(type: ts.Type): string | undefined {
    return this.byType.get(type);
  }

  claim(type: ts.Type, base: string): string {
    let name = base;
    for (let n = 2; this.taken.has(name); n++) name = `${base}_${n}`;
    this.taken.add(name);
    this.byType.set(type, name);
    return name;
  }
}

/** Collapses a union of `const` schemas into one `enum`. */
function literalUnion(schemas: JSONSchema[]): JSONSchema | undefined {
  const literals = schemas.flatMap((s) =>
    s.const !== undefined && typeof s.type === "string"
      ? [{ type: s.type, value: s.const }]
      : [],
  );
  if (literals.length === 0 || literals.length !== schemas.length) {
    return undefined;
  }
  const types = [...new Set(literals.map((l) => l.type))];
  const [only, ...others] = types;
  return {
    type: others.length === 0 ? only : types,
    enum: literals.map((l) => l.value),
  };
}

function isObjectLike(type: ts.Type): boolean {
  return (type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0;
}

function isNamedObject(type: ts.Type): boolean {
  if (!(type.flags & ts.TypeFlags.Object)) return false;
  const flags = (type as ts.ObjectType).objectFlags;
  const target =
    flags & ts.ObjectFlags.Reference
      ? (type as ts.TypeReference).target.objectFlags
      : flags;
  return (target & ts.ObjectFlags.ClassOrInterface) !== 0;
}

function isPublic(symbol: ts.Symbol): boolean {
  return !(symbol.declarations ?? []).some(
    (d) =>
      ts.getCombinedModifierFlags(d) &
      (ts.ModifierFlags.Private | ts.ModifierFlags.Protected),
  );
}

function isPrivateName(symbol: ts.Symbol): boolean {
  return (symbol.declarations ?? []).some(
    (d) =>
      (ts.isPropertyDeclaration(d) || ts.isMethodDeclaration(d)) &&
      ts.isPrivateIdentifier(d.name),
  );
}

function isCallable(type: ts.Type): boolean {
  return (
    type.getCallSignatures().length > 0 && type.getProperties().length === 0
  );
}

function isExported(symbol: ts.Symbol): boolean {
  return (symbol.declarations ?? []).some((d) => {
    const modifiers = ts.canHaveModifiers(d) ? ts.getModifiers(d) : undefined;
    return (
      modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) === true ||
      d.parent?.kind === ts.SyntaxKind.ExportAssignment
    );
  });
}

function parseTagValue(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const ANY_STRING = "[\\s\\S]*";
const RADIX_INTEGER = "0[xX][\\da-fA-F]+|0[bB][01]+|0[oO][0-7]+";
const NUMBER_PATTERN = `(?:[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?|${RADIX_INTEGER})`;
const BIGINT_PATTERN = `-?(?:\\d+|${RADIX_INTEGER})`;
const CASE_PATTERNS: Record<string, string> = {
  Uppercase: "\\P{Ll}*",
  Lowercase: "\\P{Lu}*",
  Capitalize: "(?:\\P{Ll}[\\s\\S]*)?",
  Uncapitalize: "(?:\\P{Lu}[\\s\\S]*)?",
};

function holePattern(type: ts.Type): string {
  if (type.flags & ts.TypeFlags.Number) return NUMBER_PATTERN;
  if (type.flags & ts.TypeFlags.BigInt) return BIGINT_PATTERN;
  if (type.flags & ts.TypeFlags.StringMapping) {
    const mapping = type as ts.StringMappingType;
    if (mapping.type.flags & ts.TypeFlags.String) {
      return CASE_PATTERNS[mapping.symbol.name] ?? ANY_STRING;
    }
  }
  return ANY_STRING;
}

function keyPattern(type: ts.Type): string | undefined {
  if (type.flags & ts.TypeFlags.TemplateLiteral) {
    return templatePattern(type as ts.TemplateLiteralType);
  }
  if (type.flags & (ts.TypeFlags.Number | ts.TypeFlags.StringMapping)) {
    return holePattern(type);
  }
  return undefined;
}

function templatePattern(type: ts.TemplateLiteralType): string {
  const holes = type.types.map(holePattern);
  return type.texts
    .map(escapeRegExp)
    .reduce((acc, text, i) => acc + (holes[i - 1] ?? "") + text);
}
