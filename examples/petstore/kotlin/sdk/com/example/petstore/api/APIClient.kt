package com.example.petstore.api

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.DeserializationStrategy
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import java.util.concurrent.TimeUnit

/**
 * Runtime helper every per-tag impl class delegates to. Owns the
 * transport-level concerns — `OkHttpClient`, `Json`, the interceptor
 * pipeline — and provides one source of truth for status-code
 * dispatch and decoding.
 *
 *  - `execute<T>(request, deserializer, …)`       — decodes a 2xx body to `T`.
 *  - `executeUnit(request, …)`                    — discards the body.
 *  - `executeWithResponse<T>(request, deserializer,`
 *    `…)`                                          — decode + raw `Response`.
 *  - `executeUnitWithResponse(request, …)`        — raw `Response` only.
 *  - `executeRaw(request, …)`                     — raw `(ByteArray, Response)`,
 *                                                    used by multi-2xx ops.
 *
 * Status-code dispatch lives in `sendAndDispatch`; 2xx returns the
 * body bytes, 4xx/5xx throw the matching `APIError` subclass.
 */
public class APIClient(
    public var baseUrl: HttpUrl,
    public val httpClient: OkHttpClient = OkHttpClient(),
    public val json: Json =
        Json {
            ignoreUnknownKeys = true
            encodeDefaults = true
        },
    public val interceptors: APIInterceptors = APIInterceptors(),
    public val auth: MutableMap<String, Auth> = mutableMapOf(),
) {
    public suspend fun <T> execute(
        request: Request,
        deserializer: DeserializationStrategy<T>,
        timeout: Long? = null,
        extraInterceptors: List<suspend (Request) -> Request> = emptyList(),
        responseValidator: (suspend (ByteArray, Response) -> Unit)? = null,
        responseTransformer: (suspend (ByteArray) -> ByteArray)? = null,
        errorTypes: Map<String, DeserializationStrategy<*>> = emptyMap(),
    ): T {
        val (data, response) = sendAndDispatch(request, timeout, extraInterceptors, errorTypes)
        responseValidator?.invoke(data, response)
        val body = responseTransformer?.invoke(data) ?: data
        return try {
            json.decodeFromString(deserializer, body.decodeToString())
        } catch (e: Throwable) {
            throw APIError.DecodingFailed(e)
        }
    }

    public suspend fun executeUnit(
        request: Request,
        timeout: Long? = null,
        extraInterceptors: List<suspend (Request) -> Request> = emptyList(),
        responseValidator: (suspend (ByteArray, Response) -> Unit)? = null,
        errorTypes: Map<String, DeserializationStrategy<*>> = emptyMap(),
    ) {
        val (data, response) = sendAndDispatch(request, timeout, extraInterceptors, errorTypes)
        responseValidator?.invoke(data, response)
    }

    public suspend fun <T> executeWithResponse(
        request: Request,
        deserializer: DeserializationStrategy<T>,
        timeout: Long? = null,
        extraInterceptors: List<suspend (Request) -> Request> = emptyList(),
        responseValidator: (suspend (ByteArray, Response) -> Unit)? = null,
        responseTransformer: (suspend (ByteArray) -> ByteArray)? = null,
        errorTypes: Map<String, DeserializationStrategy<*>> = emptyMap(),
    ): APIResult<T> {
        val (data, response) = sendAndDispatch(request, timeout, extraInterceptors, errorTypes)
        responseValidator?.invoke(data, response)
        val body = responseTransformer?.invoke(data) ?: data
        return try {
            APIResult(json.decodeFromString(deserializer, body.decodeToString()), response)
        } catch (e: Throwable) {
            throw APIError.DecodingFailed(e)
        }
    }

    public suspend fun executeUnitWithResponse(
        request: Request,
        timeout: Long? = null,
        extraInterceptors: List<suspend (Request) -> Request> = emptyList(),
        responseValidator: (suspend (ByteArray, Response) -> Unit)? = null,
        errorTypes: Map<String, DeserializationStrategy<*>> = emptyMap(),
    ): Response {
        val (data, response) = sendAndDispatch(request, timeout, extraInterceptors, errorTypes)
        responseValidator?.invoke(data, response)
        return response
    }

    public suspend fun executeRaw(
        request: Request,
        timeout: Long? = null,
        extraInterceptors: List<suspend (Request) -> Request> = emptyList(),
        responseValidator: (suspend (ByteArray, Response) -> Unit)? = null,
        responseTransformer: (suspend (ByteArray) -> ByteArray)? = null,
        errorTypes: Map<String, DeserializationStrategy<*>> = emptyMap(),
    ): Pair<ByteArray, Response> {
        val (data, response) = sendAndDispatch(request, timeout, extraInterceptors, errorTypes)
        responseValidator?.invoke(data, response)
        val body = responseTransformer?.invoke(data) ?: data
        return body to response
    }

    private suspend fun sendAndDispatch(
        request: Request,
        timeout: Long?,
        extraInterceptors: List<suspend (Request) -> Request>,
        errorTypes: Map<String, DeserializationStrategy<*>>,
    ): Pair<ByteArray, Response> {
        var req = request
        for (interceptor in interceptors.request) req = interceptor(req)
        for (interceptor in extraInterceptors) req = interceptor(req)
        val callClient =
            if (timeout == null) {
                httpClient
            } else {
                httpClient.newBuilder().callTimeout(timeout, TimeUnit.MILLISECONDS).build()
            }
        val response =
            try {
                withContext(Dispatchers.IO) {
                    callClient.newCall(req).execute()
                }
            } catch (e: Throwable) {
                throw APIError.Transport(e)
            }
        val body = response.body?.bytes() ?: ByteArray(0)
        return when (val code = response.code) {
            in 200..299 -> body to response
            in 400..499 -> throw APIError.ClientError(code, body, errorPayload(errorTypes, code, body))
            in 500..599 -> throw APIError.ServerError(code, body, errorPayload(errorTypes, code, body))
            else -> throw APIError.UnexpectedStatus(code, body, errorPayload(errorTypes, code, body))
        }
    }

    /** [body] decoded as the type declared for [code], its range (`4XX`), or `default`. */
    private fun errorPayload(
        errorTypes: Map<String, DeserializationStrategy<*>>,
        code: Int,
        body: ByteArray,
    ): Any? {
        val type =
            errorTypes["$code"] ?: errorTypes["${code / 100}XX"] ?: errorTypes["default"]
                ?: return null
        return try {
            json.decodeFromString(type, body.decodeToString())
        } catch (_: IllegalArgumentException) {
            null
        }
    }
}
