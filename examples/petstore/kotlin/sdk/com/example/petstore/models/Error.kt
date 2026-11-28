package com.example.petstore.models

import kotlinx.serialization.Serializable

@Serializable
public data class Error(
    public val code: Int,
    public val message: String,
)
