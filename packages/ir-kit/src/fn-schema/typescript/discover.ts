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
  type VariableDeclaration,
} from "ts-morph";
import type {
  FunctionInfo,
  FunctionKind,
  ParameterInfo,
} from "../core/index.js";
import { type ResolvedAlias, resolveTypeExpression } from "./aliases.js";
import { parseJsDoc } from "./jsdoc.js";

export interface ResolvedParameter extends ParameterInfo {
  alias: ResolvedAlias;
  /** Defaults declared in an object destructuring pattern, keyed by property. */
  fieldDefaults?: Record<string, unknown>;
}

export interface OverloadSignature {
  parameters: ResolvedParameter[];
  returnAlias: ResolvedAlias;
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
  returnAlias: ResolvedAlias;
  overloads: OverloadSignature[];
}

export function discoverFunctions(
  project: TsMorphProject,
  files: readonly string[],
  virtualDirFor: (sourceFile: string) => string,
): DiscoveredFunction[] {
  const acc: DiscoveredFunction[] = [];
  for (const filePath of files) {
    const sf = project.getSourceFile(filePath);
    if (!sf) continue;
    acc.push(...discoverInFile(sf, virtualDirFor));
  }
  return acc;
}

function discoverInFile(
  sf: SourceFile,
  virtualDirFor: (sourceFile: string) => string,
): DiscoveredFunction[] {
  const out: DiscoveredFunction[] = [];
  const filePath = sf.getFilePath();
  const virtualDir = virtualDirFor(filePath);

  for (const fd of sf.getFunctions()) {
    const info = describeFunctionDeclaration(fd, filePath, sf, virtualDir);
    if (info) out.push(info);
  }

  for (const vd of sf.getVariableDeclarations()) {
    const info = describeVariableDeclaration(vd, filePath, sf, virtualDir);
    if (info) {
      out.push(info);
      continue;
    }
    out.push(...describeObjectLiteralMembers(vd, filePath, sf, virtualDir));
  }

  for (const cls of sf.getClasses()) {
    const className = cls.getName() ?? "";
    const exported = cls.isExported() || cls.isDefaultExport();
    for (const m of cls.getMethods()) {
      const info = describeMethod(
        m,
        filePath,
        className,
        exported,
        sf,
        virtualDir,
      );
      if (info) out.push(info);
    }
  }

  for (const ea of sf.getExportAssignments()) {
    const info = describeExportAssignment(ea, filePath, sf, virtualDir);
    if (info) out.push(info);
  }

  return out;
}

function describeFunctionDeclaration(
  fd: FunctionDeclaration,
  filePath: string,
  sf: SourceFile,
  virtualDir: string,
): DiscoveredFunction | null {
  const name = fd.getName();
  if (!name) return null;
  const exported = fd.isExported() || fd.isDefaultExport();
  const overloadDecls = collectFunctionOverloads(fd);
  const overloads = overloadDecls.map((decl) =>
    describeSignature(decl, sf, virtualDir),
  );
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
    returnAlias: impl.returnAlias,
    overloads,
  };
}

function describeVariableDeclaration(
  vd: VariableDeclaration,
  filePath: string,
  sf: SourceFile,
  virtualDir: string,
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
  const sig = describeSignature(fn, sf, virtualDir);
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
    returnAlias: sig.returnAlias,
    overloads: [sig],
  };
}

function describeObjectLiteralMembers(
  vd: VariableDeclaration,
  filePath: string,
  sf: SourceFile,
  virtualDir: string,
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
      const sig = describeSignature(prop, sf, virtualDir);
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
        returnAlias: sig.returnAlias,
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
      const sig = describeSignature(fn, sf, virtualDir);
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
        returnAlias: sig.returnAlias,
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
  virtualDir: string,
): DiscoveredFunction | null {
  const name = m.getName();
  if (!name) return null;
  if (m.isAbstract()) return null;
  const overloadDecls = collectMethodOverloads(m);
  const overloads = overloadDecls.map((decl) =>
    describeSignature(decl, sf, virtualDir),
  );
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
    returnAlias: impl.returnAlias,
    overloads,
  };
}

function describeExportAssignment(
  ea: ExportAssignment,
  filePath: string,
  sf: SourceFile,
  virtualDir: string,
): DiscoveredFunction | null {
  if (ea.isExportEquals()) return null;
  const expr = ea.getExpression();
  if (!Node.isArrowFunction(expr) && !Node.isFunctionExpression(expr))
    return null;
  const fn = expr as ArrowFunction | FunctionExpression;
  const sig = describeSignature(fn, sf, virtualDir);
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
    returnAlias: sig.returnAlias,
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

function describeSignature(
  node: SignatureNode,
  hostFile: SourceFile,
  virtualDir: string,
): OverloadSignature {
  const params = node.getParameters();
  const resolved: ResolvedParameter[] = [];
  for (let i = 0; i < params.length; i++) {
    const p = params[i]!;
    // `this` is a TS-only narrowing parameter, not a real arg.
    if (i === 0 && p.getName() === "this") continue;
    resolved.push(resolveParameter(p, resolved.length, hostFile, virtualDir));
  }
  const returnAlias = resolveTypeExpression(
    node as Node,
    node.getReturnType(),
    hostFile,
    virtualDir,
    node.getReturnTypeNode(),
  );
  return { parameters: resolved, returnAlias };
}

function resolveParameter(
  p: ParameterDeclaration,
  index: number,
  hostFile: SourceFile,
  virtualDir: string,
): ResolvedParameter {
  const typeNode = p.getTypeNode();
  const alias = resolveTypeExpression(
    p,
    p.getType(),
    hostFile,
    virtualDir,
    typeNode,
  );
  const nameNode = p.getNameNode();
  const resolved: ResolvedParameter = {
    name: p.getName(),
    index,
    optional: p.isOptional() || p.hasInitializer(),
    rest: p.isRestParameter(),
    typeText: typeNode?.getText(),
    typeName: declaredTypeName(p, typeNode),
    alias,
  };
  if (Node.isObjectBindingPattern(nameNode)) {
    resolved.name = `arg${index}`;
    const fieldDefaults = bindingDefaults(nameNode);
    if (fieldDefaults) resolved.fieldDefaults = fieldDefaults;
  } else if (Node.isArrayBindingPattern(nameNode)) {
    resolved.name = `arg${index}`;
  }
  const initial = literalValue(p.getInitializer());
  if (initial) resolved.default = initial.value;
  return resolved;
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
): Record<string, unknown> | undefined {
  const out: Record<string, unknown> = {};
  let found = false;
  for (const element of pattern.getElements()) {
    if (element.getDotDotDotToken()) continue;
    const value = literalValue(element.getInitializer());
    if (!value) continue;
    const key = element.getPropertyNameNode()?.getText() ?? element.getName();
    out[key] = value.value;
    found = true;
  }
  if (!found) return undefined;
  return out;
}

/** Evaluates initializers that are plain JSON literals; anything else yields `undefined`. */
function literalValue(node: Node | undefined): { value: unknown } | undefined {
  if (!node) return undefined;
  if (
    Node.isAsExpression(node) ||
    Node.isSatisfiesExpression(node) ||
    Node.isParenthesizedExpression(node)
  ) {
    return literalValue(node.getExpression());
  }
  if (Node.isStringLiteral(node) || Node.isNoSubstitutionTemplateLiteral(node))
    return { value: node.getLiteralValue() };
  if (Node.isNumericLiteral(node)) return { value: node.getLiteralValue() };
  if (Node.isTrueLiteral(node)) return { value: true };
  if (Node.isFalseLiteral(node)) return { value: false };
  if (Node.isNullLiteral(node)) return { value: null };
  if (Node.isPrefixUnaryExpression(node)) {
    const operand = node.getOperand();
    if (
      node.getOperatorToken() === SyntaxKind.MinusToken &&
      Node.isNumericLiteral(operand)
    ) {
      return { value: -operand.getLiteralValue() };
    }
    return undefined;
  }
  if (Node.isArrayLiteralExpression(node)) {
    const items: unknown[] = [];
    for (const element of node.getElements()) {
      const item = literalValue(element);
      if (!item) return undefined;
      items.push(item.value);
    }
    return { value: items };
  }
  if (Node.isObjectLiteralExpression(node)) {
    const obj: Record<string, unknown> = {};
    for (const prop of node.getProperties()) {
      if (!Node.isPropertyAssignment(prop)) return undefined;
      const value = literalValue(prop.getInitializer());
      if (!value) return undefined;
      const key = prop.getNameNode();
      if (Node.isStringLiteral(key) || Node.isNumericLiteral(key)) {
        obj[String(key.getLiteralValue())] = value.value;
      } else if (Node.isIdentifier(key)) {
        obj[key.getText()] = value.value;
      } else {
        return undefined;
      }
    }
    return { value: obj };
  }
  return undefined;
}

export function stripAlias(p: ResolvedParameter): ParameterInfo {
  const info: ParameterInfo = {
    name: p.name,
    index: p.index,
    optional: p.optional,
    rest: p.rest,
  };
  if (p.typeText !== undefined) info.typeText = p.typeText;
  if (p.typeName !== undefined) info.typeName = p.typeName;
  if (p.default !== undefined) info.default = p.default;
  return info;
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
      o.returnAlias.hasUnresolvedGenerics ||
      o.parameters.some((p) => p.alias.hasUnresolvedGenerics),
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
