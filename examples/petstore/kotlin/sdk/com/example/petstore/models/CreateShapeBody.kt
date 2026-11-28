package com.example.petstore.models

import com.example.petstore.api.OneOfSerializer
import com.example.petstore.api.oneOfVariant
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.serializer

@Serializable(with = CreateShapeBody.Serializer::class)
public sealed interface CreateShapeBody {
    public object Serializer : OneOfSerializer<CreateShapeBody>(
        "CreateShapeBody",
        "kind",
        listOf(oneOfVariant("circle", Circle.serializer()), oneOfVariant("rect", Rect.serializer())),
    )
}
