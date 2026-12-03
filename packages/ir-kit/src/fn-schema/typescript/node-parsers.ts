import path from "node:path";
import {
  type BaseType,
  type Context,
  derefType,
  FunctionType,
  LogicError,
  type NodeParser,
  ObjectProperty,
  ObjectType,
  OptionalType,
  type SubNodeParser,
  TupleType,
  UnionType,
} from "ts-json-schema-generator";
import { ts as compiler } from "ts-morph";
import type * as TS from "typescript";

/** ts-morph bundles its own `typescript`; the generator is typed against the workspace one. */
const ts = compiler as unknown as typeof TS;

/**
 * `typeof` a namespace import or a function, which the generator's own
 * `typeof` parser rejects: a namespace becomes an object of its value
 * exports, a function a function type with its parameters.
 */
export class ValueTypeofNodeParser implements SubNodeParser {
  constructor(
    private readonly checker: TS.TypeChecker,
    private readonly childNodeParser: NodeParser,
    private readonly rootDir: string,
  ) {}

  supportsNode(node: TS.Node): boolean {
    if (!ts.isTypeQueryNode(node)) return false;
    const symbol = this.target(node);
    if (!symbol) return false;
    return isModule(symbol) || isFunction(symbol.valueDeclaration);
  }

  createType(node: TS.TypeQueryNode, context: Context): BaseType {
    const symbol = this.target(node);
    if (!symbol) throw new LogicError(node, "No symbol for type query");
    if (!isModule(symbol)) return this.valueType(node, symbol, context);
    const properties = this.checker
      .getExportsOfModule(symbol)
      .map((exported) => [exported, this.resolve(exported)] as const)
      .filter(([, value]) => value.flags & ts.SymbolFlags.Value)
      .map(
        ([exported, value]) =>
          new ObjectProperty(
            exported.name,
            this.valueType(node, value, context),
            true,
          ),
      );
    return new ObjectType(
      `typeof-${this.moduleName(symbol)}`,
      [],
      properties,
      false,
    );
  }

  private valueType(
    node: TS.Node,
    symbol: TS.Symbol,
    context: Context,
  ): BaseType {
    const decl = symbol.valueDeclaration;
    if (isFunction(decl)) return this.childNodeParser.createType(decl, context);
    if (decl && ts.isVariableDeclaration(decl)) {
      const typed = decl.type ?? decl.initializer;
      if (typed) return this.childNodeParser.createType(typed, context);
    }
    throw new LogicError(
      node,
      `Unsupported export "${symbol.name}" in type query`,
    );
  }

  /** Stable across machines, and unique where two namespaces share a local name. */
  private moduleName(symbol: TS.Symbol): string {
    const file = symbol.valueDeclaration?.getSourceFile().fileName;
    if (!file) return symbol.name;
    const relative = path.relative(this.rootDir, file);
    return relative.slice(0, relative.length - path.extname(relative).length);
  }

  private target(node: TS.TypeQueryNode): TS.Symbol | undefined {
    const symbol = this.checker.getSymbolAtLocation(node.exprName);
    return symbol && this.resolve(symbol);
  }

  private resolve(symbol: TS.Symbol): TS.Symbol {
    return symbol.flags & ts.SymbolFlags.Alias
      ? this.checker.getAliasedSymbol(symbol)
      : symbol;
  }
}

/** The standard library's `Parameters<F>`, read from the function type's parameters. */
export class ParametersNodeParser implements SubNodeParser {
  private readonly checker: TS.TypeChecker;

  constructor(
    private readonly program: TS.Program,
    private readonly childNodeParser: NodeParser,
  ) {
    this.checker = program.getTypeChecker();
  }

  supportsNode(node: TS.Node): boolean {
    if (!ts.isTypeReferenceNode(node)) return false;
    if (!ts.isIdentifier(node.typeName)) return false;
    if (node.typeName.text !== "Parameters") return false;
    const decl = this.checker
      .getSymbolAtLocation(node.typeName)
      ?.getDeclarations()?.[0];
    return (
      decl !== undefined &&
      this.program.isSourceFileDefaultLibrary(decl.getSourceFile())
    );
  }

  createType(node: TS.TypeReferenceNode, context: Context): BaseType {
    const [arg] = node.typeArguments ?? [];
    if (!arg) throw new LogicError(node, "Parameters needs a type argument");
    return parametersOf(
      node,
      derefType(this.childNodeParser.createType(arg, context)),
    );
  }
}

function parametersOf(node: TS.Node, type: BaseType): BaseType {
  if (type instanceof UnionType) {
    return new UnionType(
      type.getTypes().map((t) => parametersOf(node, derefType(t))),
    );
  }
  if (!(type instanceof FunctionType)) {
    throw new LogicError(
      node,
      `Parameters needs a function type, got "${type.getId()}"`,
    );
  }
  const params = type.getNamedArguments()?.getProperties() ?? [];
  return new TupleType(
    params.map((p) =>
      p.isRequired() ? p.getType() : new OptionalType(p.getType()),
    ),
  );
}

function isModule(symbol: TS.Symbol): boolean {
  return (symbol.flags & ts.SymbolFlags.ValueModule) !== 0;
}

function isFunction(decl: TS.Node | undefined): decl is TS.FunctionDeclaration {
  return decl !== undefined && ts.isFunctionDeclaration(decl);
}
