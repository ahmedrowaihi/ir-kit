import type { SwDecl } from "../../ast/index.js";
import {
  swAssoc,
  swData,
  swEnum,
  swEnumCase,
  swInt,
  swOptional,
  swRef,
} from "../../ast/index.js";

/**
 * The typed error every impl method throws on non-2xx responses.
 *
 *  - `clientError(statusCode:body:payload:)`      — 4XX
 *  - `serverError(statusCode:body:payload:)`      — 5XX
 *  - `unexpectedStatus(statusCode:body:payload:)` — 1XX/3XX/anything outside 2-5
 *  - `decodingFailed(_:)`                — JSONDecoder threw on a 2XX body
 *  - `transport(_:)`                     — URLSession/network-layer failure
 *
 * Consumers `catch` and pattern-match. `body` is the raw `Data`;
 * `payload` is it decoded as the type the spec declares for that status
 * (e.g. `Error`), or nil when it declares none.
 */
export function apiErrorEnum(): SwDecl {
  const errorRef = swRef("Swift.Error");
  return swEnum({
    name: "APIError",
    access: "public",
    conforms: ["Swift.Error"],
    runtime: true,
    cases: [
      swEnumCase("clientError", undefined, [
        swAssoc(swInt, "statusCode"),
        swAssoc(swData, "body"),
        swAssoc(swOptional(swRef("Any")), "payload"),
      ]),
      swEnumCase("serverError", undefined, [
        swAssoc(swInt, "statusCode"),
        swAssoc(swData, "body"),
        swAssoc(swOptional(swRef("Any")), "payload"),
      ]),
      swEnumCase("unexpectedStatus", undefined, [
        swAssoc(swInt, "statusCode"),
        swAssoc(swData, "body"),
        swAssoc(swOptional(swRef("Any")), "payload"),
      ]),
      swEnumCase("decodingFailed", undefined, [swAssoc(errorRef)]),
      swEnumCase("transport", undefined, [swAssoc(errorRef)]),
    ],
  });
}
