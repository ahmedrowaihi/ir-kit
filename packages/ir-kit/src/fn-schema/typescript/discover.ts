import type { JSONSchema7Type } from "json-schema";
import {
  type ArrowFunction,
  type ExportAssignment,
  type FunctionDeclaration,
  type FunctionExpression,
  type MethodDeclaration,
  type MethodSignature,
  Node,
  type ObjectBindingPattern,
  type ObjectLiteralExpression,
  type ParameterDeclaration,
  type SignaturedDeclaration,
  type SourceFile,
  SyntaxKind,
  type Project as TsMorphProject,
  type TypeNode,
  ts,
  type VariableDeclaration,
} from "ts-morph";
import type {
  FunctionInfo,
  FunctionKind,
  ParameterInfo,
} from "../core/index.js";
import { parseJsDoc } from "./jsdoc.js";

export interface ResolvedParameter extends ParameterInfo {
  resolveType: () => ts.Type;
  /** Defaults declared in an object destructuring pattern, keyed by property. */
  fieldDefaults?: Record<string, JSONSchema7Type>;
}

export interface OverloadSignature {
  parameters: ResolvedParameter[];
  resolveReturnType: () => ts.Type;
}

/**
 * Pre-resolved handle the schema step assembles into a virtual file. The
 * implementation signature is mirrored at the top level for convenience;
 * `overloads` always includes it as its last entry.
 */
export interface DiscoveredFunction extends FunctionInfo {
  sourceFilePath: string;
  importable: boolean;
  resolvedParameters: ResolvedParameter[];
  resolveReturnType: () => ts.Type;
  overloads: OverloadSignature[];
}

export function discoverFunctions(
  project: TsMorphProject,
  files: readonly string[],
): DiscoveredFunction[] {
  const acc: DiscoveredFunction[] = [];
  for (const filePath of files) {
    const sf = project.getSourceFile(filePath);
    if (!sf) continue;
    acc.push(...discoverInFile(sf));
  }
  return acc;
}

function discoverInFile(sf: SourceFile): DiscoveredFunction[] {
  const out: DiscoveredFunction[] = [];
  const filePath = sf.getFilePath();

  for (const fd of sf.getFunctions()) {
    const info = describeFunctionDeclaration(fd, filePath, sf);
    if (info) out.push(info);
  }

  for (const vd of sf.getVariableDeclarations()) {
    const info = describeVariableDeclaration(vd, filePath, sf);
    if (info) {
      out.push(info);
      continue;
    }
    out.push(...describeObjectLiteralMembers(vd, filePath, sf));
  }

  for (const cls of sf.getClasses()) {
    const className = cls.getName() ?? "";
    const exported = cls.isExported() || cls.isDefaultExport();
    for (const m of cls.getMethods()) {
      const info = describeMethod(m, filePath, className, exported, sf);
      if (info) out.push(info);
    }
  }

  for (const ea of sf.getExportAssignments()) {
    const info = describeExportAssignment(ea, filePath, sf);
    if (info) out.push(info);
  }

  return out;
}

function describeFunctionDeclaration(
  fd: FunctionDeclaration,
  filePath: string,
  sf: SourceFile,
): DiscoveredFunction | null {
  const name = fd.getName();
  if (!name) return null;
  const exported = fd.isExported() || fd.isDefaultExport();
  const overloadDecls = collectFunctionOverloads(fd);
  const overloads = overloadDecls.map((decl) => describeSignature(decl));
  const impl = overloads[overloads.length - 1];
  if (!impl) return null;
  return {
    name,
    file: filePath,
    location: positionOf(fd),
    kind: "function",
    language: "typescript",
    exported,
    async: fd.isAsync(),
    generic: hasUnresolvedGenerics(fd.getTypeParameters().length, overloads),
    parameters: impl.parameters.map(stripAlias),
    jsDoc: parseJsDoc(fd.getJsDocs()),
    sourceFilePath: filePath,
    importable: exported,
    resolvedParameters: impl.parameters,
    resolveReturnType: impl.resolveReturnType,
    overloads,
  };
}

function describeVariableDeclaration(
  vd: VariableDeclaration,
  filePath: string,
  sf: SourceFile,
): DiscoveredFunction | null {
  const init = vd.getInitializer();
  if (!init) return null;
  if (!Node.isArrowFunction(init) && !Node.isFunctionExpression(init))
    return null;

  const stmt = vd.getVariableStatement();
  const exported = stmt?.isExported() ?? false;
  const name = vd.getName();
  const fn = init as ArrowFunction | FunctionExpression;
  const kind: FunctionKind = Node.isArrowFunction(init)
    ? "arrow"
    : "expression";
  const sig = describeSignature(fn);
  return {
    name,
    file: filePath,
    location: positionOf(vd),
    kind,
    language: "typescript",
    exported,
    async: fn.isAsync(),
    generic: hasUnresolvedGenerics(fn.getTypeParameters().length, [sig]),
    parameters: sig.parameters.map(stripAlias),
    jsDoc: parseJsDoc(stmt?.getJsDocs() ?? []),
    sourceFilePath: filePath,
    importable: exported,
    resolvedParameters: sig.parameters,
    resolveReturnType: sig.resolveReturnType,
    overloads: [sig],
  };
}

function describeObjectLiteralMembers(
  vd: VariableDeclaration,
  filePath: string,
  sf: SourceFile,
): DiscoveredFunction[] {
  const init = vd.getInitializer();
  if (!init || !Node.isObjectLiteralExpression(init)) return [];
  const stmt = vd.getVariableStatement();
  const exported = stmt?.isExported() ?? false;
  const containerName = vd.getName();

  const out: DiscoveredFunction[] = [];
  const obj = init as ObjectLiteralExpression;
  for (const prop of obj.getProperties()) {
    if (Node.isMethodDeclaration(prop)) {
      const memberName = prop.getName();
      const sig = describeSignature(prop);
      out.push({
        name: memberName,
        file: filePath,
        location: positionOf(prop),
        kind: "method",
        language: "typescript",
        exported,
        async: prop.isAsync(),
        generic: prop.getTypeParameters().length > 0,
        parameters: sig.parameters.map(stripAlias),
        jsDoc: parseJsDoc(prop.getChildrenOfKind(SyntaxKind.JSDoc)),
        className: containerName,
        sourceFilePath: filePath,
        importable: exported,
        resolvedParameters: sig.parameters,
        resolveReturnType: sig.resolveReturnType,
        overloads: [sig],
      });
      continue;
    }
    if (Node.isPropertyAssignment(prop)) {
      const memberInit = prop.getInitializer();
      if (
        !memberInit ||
        (!Node.isArrowFunction(memberInit) &&
          !Node.isFunctionExpression(memberInit))
      )
        continue;
      const fn = memberInit as ArrowFunction | FunctionExpression;
      const sig = describeSignature(fn);
      const memberName = prop.getName();
      out.push({
        name: memberName,
        file: filePath,
        location: positionOf(prop),
        kind: Node.isArrowFunction(memberInit) ? "arrow" : "expression",
        language: "typescript",
        exported,
        async: fn.isAsync(),
        generic: fn.getTypeParameters().length > 0,
        parameters: sig.parameters.map(stripAlias),
        jsDoc: parseJsDoc(prop.getChildrenOfKind(SyntaxKind.JSDoc)),
        className: containerName,
        sourceFilePath: filePath,
        importable: exported,
        resolvedParameters: sig.parameters,
        resolveReturnType: sig.resolveReturnType,
        overloads: [sig],
      });
    }
  }
  return out;
}

function describeMethod(
  m: MethodDeclaration,
  filePath: string,
  className: string,
  classExported: boolean,
  sf: SourceFile,
): DiscoveredFunction | null {
  const name = m.getName();
  if (!name) return null;
  if (m.isAbstract()) return null;
  const overloadDecls = collectMethodOverloads(m);
  const overloads = overloadDecls.map((decl) => describeSignature(decl));
  const impl = overloads[overloads.length - 1];
  if (!impl) return null;
  return {
    name,
    file: filePath,
    location: positionOf(m),
    kind: "method",
    language: "typescript",
    exported: classExported,
    async: m.isAsync(),
    generic: hasUnresolvedGenerics(m.getTypeParameters().length, overloads),
    parameters: impl.parameters.map(stripAlias),
    jsDoc: parseJsDoc(m.getJsDocs()),
    className,
    decorators: m.getDecorators().map((d) => d.getName()),
    sourceFilePath: filePath,
    importable: classExported,
    resolvedParameters: impl.parameters,
    resolveReturnType: impl.resolveReturnType,
    overloads,
  };
}

function describeExportAssignment(
  ea: ExportAssignment,
  filePath: string,
  sf: SourceFile,
): DiscoveredFunction | null {
  if (ea.isExportEquals()) return null;
  const expr = ea.getExpression();
  if (!Node.isArrowFunction(expr) && !Node.isFunctionExpression(expr))
    return null;
  const fn = expr as ArrowFunction | FunctionExpression;
  const sig = describeSignature(fn);
  const kind: FunctionKind = Node.isArrowFunction(expr)
    ? "arrow"
    : "expression";
  return {
    name: "default",
    file: filePath,
    location: positionOf(ea),
    kind,
    language: "typescript",
    exported: true,
    async: fn.isAsync(),
    generic: hasUnresolvedGenerics(fn.getTypeParameters().length, [sig]),
    parameters: sig.parameters.map(stripAlias),
    jsDoc: parseJsDoc(ea.getJsDocs()),
    sourceFilePath: filePath,
    importable: true,
    resolvedParameters: sig.parameters,
    resolveReturnType: sig.resolveReturnType,
    overloads: [sig],
  };
}

type SignatureNode =
  | FunctionDeclaration
  | ArrowFunction
  | FunctionExpression
  | MethodDeclaration
  | MethodSignature
  | SignaturedDeclaration;

function describeSignature(node: SignatureNode): OverloadSignature {
  const params = node.getParameters();
  const resolved: ResolvedParameter[] = [];
  for (let i = 0; i < params.length; i++) {
    const p = params[i]!;
    // `this` is a TS-only narrowing parameter, not a real arg.
    if (i === 0 && p.getName() === "this") continue;
    resolved.push(resolveParameter(p, resolved.length));
  }
  return {
    parameters: resolved,
    resolveReturnType: () => node.getReturnType().compilerType,
  };
}

function resolveParameter(
  p: ParameterDeclaration,
  index: number,
): ResolvedParameter {
  const typeNode = p.getTypeNode();
  const nameNode = p.getNameNode();
  const destructured =
    Node.isObjectBindingPattern(nameNode) ||
    Node.isArrayBindingPattern(nameNode);
  return {
    name: destructured ? `arg${index}` : p.getName(),
    index,
    optional: p.isOptional() || p.hasInitializer(),
    rest: p.isRestParameter(),
    typeText: typeNode?.getText(),
    typeName: declaredTypeName(p, typeNode),
    default: literalValue(p.getInitializer()),
    fieldDefaults: Node.isObjectBindingPattern(nameNode)
      ? bindingDefaults(nameNode)
      : undefined,
    resolveType: () => p.getType().compilerType,
  };
}

function declaredTypeName(
  p: ParameterDeclaration,
  typeNode: TypeNode | undefined,
): string | undefined {
  if (typeNode && Node.isTypeReference(typeNode)) {
    const ref = typeNode.getTypeName();
    if (Node.isQualifiedName(ref)) return ref.getRight().getText();
    return ref.getText();
  }
  const type = p.getType();
  const name = type.getAliasSymbol()?.getName() ?? type.getSymbol()?.getName();
  if (!name || name.startsWith("__")) return undefined;
  return name;
}

function bindingDefaults(
  pattern: ObjectBindingPattern,
): Record<string, JSONSchema7Type> | undefined {
  const out: Record<string, JSONSchema7Type> = {};
  for (const element of pattern.getElements()) {
    const value = literalValue(element.getInitializer());
    if (value === undefined) continue;
    const key = element.getPropertyNameNode()?.getText() ?? element.getName();
    out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** The initializer's value when it is a JSON literal. */
function literalValue(node: Node | undefined): JSONSchema7Type | undefined {
  if (!node) return undefined;
  if (
    Node.isAsExpression(node) ||
    Node.isSatisfiesExpression(node) ||
    Node.isParenthesizedExpression(node)
  ) {
    return literalValue(node.getExpression());
  }
  if (Node.isStringLiteral(node) || Node.isNoSubstitutionTemplateLiteral(node))
    return node.getLiteralValue();
  if (Node.isNumericLiteral(node)) return node.getLiteralValue();
  if (Node.isTrueLiteral(node)) return true;
  if (Node.isFalseLiteral(node)) return false;
  if (Node.isNullLiteral(node)) return null;
  if (
    Node.isPrefixUnaryExpression(node) &&
    node.getOperatorToken() === SyntaxKind.MinusToken
  ) {
    const operand = node.getOperand();
    if (Node.isNumericLiteral(operand)) return -operand.getLiteralValue();
    return undefined;
  }
  if (Node.isArrayLiteralExpression(node)) {
    const items: JSONSchema7Type[] = [];
    for (const element of node.getElements()) {
      const item = literalValue(element);
      if (item === undefined) return undefined;
      items.push(item);
    }
    return items;
  }
  if (Node.isObjectLiteralExpression(node)) {
    const obj: Record<string, JSONSchema7Type> = {};
    for (const prop of node.getProperties()) {
      if (!Node.isPropertyAssignment(prop)) return undefined;
      const value = literalValue(prop.getInitializer());
      const key = prop.getNameNode();
      if (value === undefined || Node.isComputedPropertyName(key)) {
        return undefined;
      }
      obj[propertyKey(key)] = value;
    }
    return obj;
  }
  return undefined;
}

function propertyKey(key: Node): string {
  if (Node.isStringLiteral(key) || Node.isNumericLiteral(key)) {
    return String(key.getLiteralValue());
  }
  return key.getText();
}

export function stripAlias(p: ResolvedParameter): ParameterInfo {
  const {
    resolveType: _resolveType,
    fieldDefaults: _fieldDefaults,
    ...rest
  } = p;
  return rest;
}

/**
 * Methods on generic classes (`class Box<T> { get(): T }`) declare zero
 * type parameters at the method level but `T` still escapes into the
 * resolved signature; treat them as generic so the skip path triggers.
 */
function hasUnresolvedGenerics(
  declaredTypeParamCount: number,
  overloads: OverloadSignature[],
): boolean {
  if (declaredTypeParamCount > 0) return true;
  return overloads.some(
    (o) =>
      hasTypeParameter(o.resolveReturnType()) ||
      o.parameters.some((p) => hasTypeParameter(p.resolveType())),
  );
}

function collectFunctionOverloads(
  impl: FunctionDeclaration,
): FunctionDeclaration[] {
  const overloads = impl.getOverloads();
  return [...overloads, impl];
}

function collectMethodOverloads(impl: MethodDeclaration): MethodDeclaration[] {
  const overloads = impl.getOverloads();
  return [...overloads, impl];
}

function positionOf(node: Node): { line: number; column: number } {
  const sf = node.getSourceFile();
  const pos = node.getStart();
  const { line, column } = sf.getLineAndColumnAtPos(pos);
  return { line, column };
}

function hasTypeParameter(type: ts.Type, seen = new Set<ts.Type>()): boolean {
  if (seen.has(type)) return false;
  seen.add(type);
  if (type.flags & ts.TypeFlags.TypeParameter) return true;
  if (type.isUnionOrIntersection()) {
    return type.types.some((t) => hasTypeParameter(t, seen));
  }
  const args =
    (type as ts.TypeReference).typeArguments ?? type.aliasTypeArguments;
  return args?.some((t) => hasTypeParameter(t, seen)) ?? false;
}
