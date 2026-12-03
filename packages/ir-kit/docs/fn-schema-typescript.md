# @ir-kit/kit/fn-schema/typescript

TypeScript extractor for fn-schema. The default TS implementation of the `Extractor` contract from `core`.

Most users don't import this directly — they use the [`cli`](../cli/README.md). Reach for the programmatic API when you're building tooling on top of fn-schema.

## Install

```bash
pnpm add @ir-kit/kit
```

## Quick start

```ts
import { extract } from "@ir-kit/kit/fn-schema/typescript"

const result = await extract({
  files: ["src/api/handlers.ts"],
  tsConfigPath: "./tsconfig.json",
})

for (const sig of result.signatures) {
  console.log(sig.id, sig.input, sig.output)
}
```

`extract` is a one-shot helper. For repeat calls (server endpoints, dev mode, watch), use [`createProject`](../core/README.md) from `core` directly with `typescript()` as the extractor — it keeps the ts-morph project warm.

## What it discovers

- `function foo() {}` declarations
- `const foo = () => {}` and `const foo = function() {}`
- Class methods (instance + static, exported classes)
- Object-literal members: `export const api = { create() {}, tag: () => {} }`
- Default-export arrows: `export default (input) => {}`
- Function and method overloads (configurable via `signature.overloads`)
- `this` parameter is auto-skipped

## What it extracts

- Multi-parameter functions — `signature.parameters` controls layout (`array` / `first-only` / `object`)
- Async returns — `Promise<T>` auto-unwrapped (toggle via `signature.unwrapPromise`)
- Context parameters — parameters typed as one of `signature.contextTypes` (default `["AbortSignal"]`) are left out of `input` and listed in `entry.context`
- `@param name text` / `@param name.field text` → `description`; JSON-literal parameter and destructuring defaults → `default`
- Destructured parameters are named `arg0`, `arg1`, …
- Generic functions — skipped by default (set `signature.generics: "erase"` to coerce to `unknown`)
- Branded types (`type X = string & { __brand: "X" }`) — phantom stripped, identity preserved when the keyword is on
- Well-known types canonicalized: `Date`, `URL`, `RegExp`, `File`, `Blob`, `Buffer`, `Uint8Array`, `ArrayBuffer`, `bigint`
- `symbol` and function-as-input → `NOT_REPRESENTABLE` diagnostic

## Filters

```ts
extract({
  files: ["src/api/**/*.ts"],
  include: {
    exported: true,
    name: /^create/,
    jsDocTag: "schema",
    kind: ["function", "method"],
  },
  exclude: { name: /^_/, jsDocTag: "internal" },
  filter: (fn) => fn.async,
})
```

## How the type resolution works

Each parameter and return type is read from the TypeScript checker after it has resolved it, so aliases, utility types, mapped and conditional types, `keyof`, indexed access and `typeof` arrive already evaluated. The schema builder then handles one kind of resolved type at a time: mapped and branded types, named definitions, unions, literals, templates, primitives, tuples, arrays, `Map`/`Set`/`Promise`, and objects.

Named types declared in your sources (interfaces, classes, enums, type aliases) become shared `definitions` referenced by `$ref`; generic instances are named as TypeScript prints them (`Page<Chunk>`). Type mappers and the built-in well-known types (`Date`, `URL`, `Buffer`, …) replace a type by name before its structure is read. One program serves every function in a run.

## Diagnostics

Subscribe via `extract({ onDiagnostic: (d) => ... })` or read `result.diagnostics`. Codes are documented in [`core/README.md`](../core/README.md#diagnostics).
