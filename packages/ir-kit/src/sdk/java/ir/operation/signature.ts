import type { Namespace } from "../../../../codegen/index.js";
import { camel, pascal } from "../../../../codegen/index.js";
import type { IR } from "../../../../ir/index.js";
import {
  deriveBaseName,
  errorResponses,
  type HttpMethod,
  type LocatedParam,
  operationDocLine,
} from "../../../../openapi/index.js";

import { type JParam, type JType, jParam, jRef } from "../../ast/index.js";
import { schemaToType, type TypeCtx } from "../type/index.js";
import { buildBodyParams } from "./body.js";
import { buildNonBodyParams } from "./params.js";
import { returnTypeFor } from "./response.js";

export interface OperationSignature {
  name: string;
  ownerName: string;
  /** Every parameter except the trailing `RequestOptions options`. */
  params: ReadonlyArray<JParam>;
  returnType: JType;
  doc: string;
  locatedParams: ReadonlyArray<LocatedParam>;
  op: IR.Operation;
  method: HttpMethod;
  pathStr: string;
  securitySchemeNames: ReadonlyArray<string>;
  responseCases: ReadonlyArray<ResponseCase>;
  /** Names of `params` the spec marks optional (non-body only). */
  optionalParams: ReadonlyArray<string>;
  /** Payload type per error status (`"404"`, `"4XX"`, `"default"`). */
  errorTypes: ReadonlyArray<{ status: string; type: JType }>;
}

export interface ResponseCase {
  statusCode: string;
  caseName: string;
  payloadType?: JType;
}

export const optionsParam = (): JParam =>
  jParam("options", jRef("RequestOptions"));

export function operationSignature(
  op: IR.Operation,
  method: HttpMethod,
  pathStr: string,
  emit: TypeCtx["emit"],
  names: Namespace,
): OperationSignature {
  const name = deriveBaseName(op, method, pathStr);
  const ownerName = pascal(name);
  const ctx: TypeCtx = { emit, names, ownerName, propPath: [] };
  const {
    params: nonBody,
    located,
    optional: optionalParams,
  } = buildNonBodyParams(op, ctx);
  const bodyParams = op.body ? buildBodyParams(op.body, ctx) : [];
  const { type: returnType, cases: responseCases } = returnTypeFor(op, {
    ...ctx,
    propPath: ["response"],
  });
  return {
    name: camel(name),
    ownerName,
    params: [...nonBody, ...bodyParams],
    returnType,
    doc: operationDocLine(method, pathStr),
    locatedParams: located,
    op,
    method,
    pathStr,
    securitySchemeNames: op.securitySchemes,
    responseCases,
    optionalParams,
    errorTypes: errorResponses(op).map(({ status, schema }) => ({
      status,
      type: schemaToType(schema, { ...ctx, propPath: ["error", status] }),
    })),
  };
}
