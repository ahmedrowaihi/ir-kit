package com.example.petstore.api

import okhttp3.Response

/** A decoded body together with the raw response it came from. */
public data class APIResult<T>(
    val body: T,
    val response: Response,
)
