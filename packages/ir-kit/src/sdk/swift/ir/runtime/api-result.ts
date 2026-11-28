import type { SwDecl } from "../../ast/index.js";
import {
  swFunParam,
  swGenericParam,
  swInit,
  swProp,
  swRef,
  swStruct,
} from "../../ast/index.js";

/** `APIResult<T>`: the decoded body and raw response every `*WithResponse` method returns. */
export function apiResultDecl(): SwDecl {
  const fields = [
    { name: "body", type: swRef("T") },
    { name: "response", type: swRef("HTTPURLResponse") },
  ];
  return {
    ...swStruct({
      name: "APIResult",
      access: "public",
      generics: [swGenericParam("T")],
      properties: fields.map((f) => swProp({ ...f, access: "public" })),
      inits: [
        swInit({
          access: "public",
          params: fields.map((f) => swFunParam(f)),
        }),
      ],
    }),
    runtime: true,
  };
}
