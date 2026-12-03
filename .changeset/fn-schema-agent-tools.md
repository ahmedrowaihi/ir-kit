---
"@ir-kit/kit": minor
---

fn-schema: emit MCP tool definitions (`emit.toMCPTools`, `ir fn-schema extract --mcp`), move context parameters such as `AbortSignal` out of `input` (`signature.contextTypes`), carry `@param` text and parameter/destructuring defaults into schemas, name destructured parameters `argN`, resolve `import("…").T` types, keep JSDoc on object-literal arrow members, and drop `{ not: {} }` branches from optional schemas.
