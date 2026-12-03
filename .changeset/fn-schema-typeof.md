---
"@ir-kit/kit": minor
---

fn-schema: `typeof` a namespace import or a function, and `Parameters<F>`, now resolve to schemas, so a discriminated union can be derived from a module's exports (`{ [K in keyof typeof ns]: { kind: K } & Parameters<(typeof ns)[K]>[0] }`) instead of being written out.
