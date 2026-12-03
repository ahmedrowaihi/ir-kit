---
"@ir-kit/kit": minor
---

fn-schema: schemas are now built from the TypeScript checker's resolved types instead of the type syntax, so anything TypeScript can resolve has a schema: utility types (`Pick`, `Omit`, `Partial`, `Required`, `Record`, `ReturnType`, `Awaited`, `Parameters`, `ConstructorParameters`, `Extract`, `Exclude`), `keyof`, indexed access, mapped and conditional types, template literals, enums, and `typeof` on values, functions and namespace imports. A discriminated union can be derived from a module's exports (`{ [K in keyof typeof ns]: { kind: K } & Parameters<(typeof ns)[K]>[0] }[keyof typeof ns]`). `ts-json-schema-generator` is no longer a peer dependency. Generic instance definitions are named as TypeScript prints them (`Page<Chunk>`).
