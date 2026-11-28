---
"@ir-kit/kit": minor
---

Go, Kotlin, Swift and Java SDKs: `oneOf`/`anyOf` bodies and models are typed unions instead of raw bytes, HTTP errors carry the spec's error schema decoded as `payload`, optional parameters can be left out at the call site (Kotlin defaults, Java overloads, Go `options ...RequestOptions`), and the Swift target takes a `swiftPackageName`. Breaking for Swift pattern matches on `APIError.clientError`/`serverError`/`unexpectedStatus`, which gain a third `payload` value.
