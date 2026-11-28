import {
  isUnit,
  type KtCallArg,
  type KtExpr,
  type KtStmt,
  type KtType,
  ktArg,
  ktBinOp,
  ktCall,
  ktExprStmt,
  ktIdent,
  ktIntLit,
  ktMember,
  ktReturn,
  ktStr,
  ktThrow,
  ktVal,
  ktWhen,
  ktWhenCase,
  typeArgs,
  typeName,
} from "../../ast/index.js";
import type {
  OperationSignature,
  ResponseCase,
} from "../operation/signature.js";
import { type SerializerAliases, serializerFor } from "./serializer.js";

/**
 * Tail of an impl method body — delegate to the runtime client. Five
 * shapes, picked from the sig:
 *
 *  - Single 2xx, `Unit`               → `client.executeUnit(builder.build(), …)`
 *  - Single 2xx, `T`                  → `return client.execute(builder.build(), <ser>, …)`
 *  - Single 2xx, `Response`           → `return client.executeUnitWithResponse(builder.build(), …)`
 *  - Single 2xx, `APIResult<T>`  → `return client.executeWithResponse(builder.build(), <ser>, …)`
 *  - Multi 2xx (sealed-class)         → `client.executeRaw(...)` + `when (response.code)` switch, decode each case
 */
export function buildSendAndDecodeStmts(
  sig: OperationSignature,
  aliases: SerializerAliases,
): ReadonlyArray<KtStmt> {
  if (sig.responseCases.length > 0)
    return buildMultiResponseStmts(aliases, sig);
  return buildSingleResponseStmts(sig, aliases);
}

/** `errorTypes = mapOf("404" to Error.serializer(), …)`, when any. */
function errorTypesArg(
  sig: OperationSignature,
  aliases: SerializerAliases,
): KtCallArg[] {
  if (sig.errorTypes.length === 0) return [];
  const pairs = sig.errorTypes.map(({ status, type }) =>
    ktArg(ktBinOp("to", ktStr(status), serializerFor(type, aliases))),
  );
  return [ktArg(ktCall(ktIdent("mapOf"), pairs), "errorTypes")];
}

// MARK: single-2xx

function buildSingleResponseStmts(
  sig: OperationSignature,
  aliases: SerializerAliases,
): ReadonlyArray<KtStmt> {
  const dispatch = classifyReturn(sig.returnType);
  const callee = ktMember(ktIdent("client"), dispatch.method);
  const args: KtCallArg[] = [
    ktArg(ktCall(ktMember(ktIdent("builder"), "build"), [])),
  ];
  if (dispatch.deserializerType) {
    args.push(ktArg(serializerFor(dispatch.deserializerType, aliases)));
  }
  args.push(
    ktArg(ktMember(ktIdent("options"), "timeout"), "timeout"),
    ktArg(
      ktMember(ktIdent("options"), "requestInterceptors"),
      "extraInterceptors",
    ),
    ktArg(
      ktMember(ktIdent("options"), "responseValidator"),
      "responseValidator",
    ),
  );
  if (dispatch.includeTransformer) {
    args.push(
      ktArg(
        ktMember(ktIdent("options"), "responseTransformer"),
        "responseTransformer",
      ),
    );
  }
  args.push(...errorTypesArg(sig, aliases));
  const call = ktCall(callee, args);
  return dispatch.discardResult ? [ktExprStmt(call)] : [ktReturn(call)];
}

interface DispatchShape {
  method:
    | "execute"
    | "executeUnit"
    | "executeWithResponse"
    | "executeUnitWithResponse";
  deserializerType?: KtType;
  includeTransformer: boolean;
  discardResult: boolean;
}

function classifyReturn(t: KtType): DispatchShape {
  if (isUnit(t)) {
    return {
      method: "executeUnit",
      includeTransformer: false,
      discardResult: true,
    };
  }
  if (typeName(t) === "Response") {
    return {
      method: "executeUnitWithResponse",
      includeTransformer: false,
      discardResult: false,
    };
  }
  if (typeName(t) === "APIResult" && typeArgs(t).length > 0) {
    return {
      method: "executeWithResponse",
      deserializerType: typeArgs(t)[0],
      includeTransformer: true,
      discardResult: false,
    };
  }
  return {
    method: "execute",
    deserializerType: t,
    includeTransformer: true,
    discardResult: false,
  };
}

// MARK: multi-2xx

function buildMultiResponseStmts(
  aliases: SerializerAliases,
  sig: OperationSignature,
): ReadonlyArray<KtStmt> {
  const wrapWithResponse = typeName(sig.returnType) === "APIResult";
  const sealedName = sig.sealedName ?? sig.ownerName;
  const args: KtCallArg[] = [
    ktArg(ktCall(ktMember(ktIdent("builder"), "build"), [])),
    ktArg(ktMember(ktIdent("options"), "timeout"), "timeout"),
    ktArg(
      ktMember(ktIdent("options"), "requestInterceptors"),
      "extraInterceptors",
    ),
    ktArg(
      ktMember(ktIdent("options"), "responseValidator"),
      "responseValidator",
    ),
    ktArg(
      ktMember(ktIdent("options"), "responseTransformer"),
      "responseTransformer",
    ),
    ...errorTypesArg(sig, aliases),
  ];
  return [
    ktVal("raw", ktCall(ktMember(ktIdent("client"), "executeRaw"), args)),
    ktVal("data", ktMember(ktIdent("raw"), "first")),
    ktVal("response", ktMember(ktIdent("raw"), "second")),
    ktWhen(
      ktMember(ktIdent("response"), "code"),
      sig.responseCases.map((c) =>
        ktWhenCase(
          [ktIntLit(Number(c.statusCode))],
          caseBody(aliases, c, sealedName, wrapWithResponse),
        ),
      ),
      [
        ktThrow(
          ktCall(ktIdent("APIError.UnexpectedStatus"), [
            ktArg(ktMember(ktIdent("response"), "code")),
            ktArg(ktIdent("data")),
          ]),
        ),
      ],
    ),
  ];
}

function caseBody(
  aliases: SerializerAliases,
  c: ResponseCase,
  sealedName: string,
  wrapWithResponse: boolean,
): ReadonlyArray<KtStmt> {
  if (!c.payloadType) {
    return [
      ktReturn(
        wrapResult(ktIdent(`${sealedName}.${c.caseName}`), wrapWithResponse),
      ),
    ];
  }
  const decoded = ktCall(
    ktMember(ktMember(ktIdent("client"), "json"), "decodeFromString"),
    [
      ktArg(serializerFor(c.payloadType, aliases)),
      ktArg(ktCall(ktMember(ktIdent("data"), "decodeToString"), [])),
    ],
  );
  return [
    ktVal("value", decoded),
    ktReturn(
      wrapResult(
        ktCall(ktIdent(`${sealedName}.${c.caseName}`), [
          ktArg(ktIdent("value")),
        ]),
        wrapWithResponse,
      ),
    ),
  ];
}

function wrapResult(value: KtExpr, withResponse: boolean): KtExpr {
  if (!withResponse) return value;
  return ktCall(ktIdent("APIResult"), [
    ktArg(value),
    ktArg(ktIdent("response")),
  ]);
}
