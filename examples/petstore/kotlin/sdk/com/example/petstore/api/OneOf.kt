package com.example.petstore.api

import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerializationException
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonDecoder
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

/** One branch of a generated oneOf type. Build it with [oneOfVariant]. */
public class OneOfVariant<T : Any>(
    public val tag: String?,
    public val matches: (T) -> Boolean,
    public val encode: (Encoder, T) -> Unit,
    public val decode: (Json, JsonElement) -> T,
)

/** A branch whose value is itself a subtype of the oneOf type. */
public inline fun <T : Any, reified S : T> oneOfVariant(
    tag: String?,
    serializer: KSerializer<S>,
): OneOfVariant<T> = oneOfVariant(tag, serializer, { it }, { it })

/** A branch that wraps a value of another type in [wrap]. */
public inline fun <T : Any, reified S : T, V> oneOfVariant(
    tag: String?,
    serializer: KSerializer<V>,
    noinline wrap: (V) -> S,
    noinline unwrap: (S) -> V,
): OneOfVariant<T> =
    OneOfVariant(
        tag = tag,
        matches = { it is S },
        encode = { encoder, value -> encoder.encodeSerializableValue(serializer, unwrap(value as S)) },
        decode = { json, element -> wrap(json.decodeFromJsonElement(serializer, element)) },
    )

/**
 * Serializer of a generated oneOf type. Decoding picks the branch the
 * discriminator names, or else the first branch that decodes.
 */
public open class OneOfSerializer<T : Any>(
    private val serialName: String,
    private val discriminator: String?,
    private val variants: List<OneOfVariant<T>>,
) : KSerializer<T> {
    override val descriptor: SerialDescriptor = JsonElement.serializer().descriptor

    override fun serialize(
        encoder: Encoder,
        value: T,
    ) {
        val variant =
            variants.firstOrNull { it.matches(value) }
                ?: throw SerializationException("$serialName has no branch for ${value::class}")
        variant.encode(encoder, value)
    }

    override fun deserialize(decoder: Decoder): T {
        val input =
            decoder as? JsonDecoder
                ?: throw SerializationException("$serialName decodes only from JSON")
        val element = input.decodeJsonElement()
        val tag = discriminator?.let { ((element as? JsonObject)?.get(it) as? JsonPrimitive)?.content }
        val tagged = variants.firstOrNull { it.tag != null && it.tag == tag }
        if (tagged != null) return tagged.decode(input.json, element)
        for (variant in variants) {
            try {
                return variant.decode(input.json, element)
            } catch (_: IllegalArgumentException) {
                continue
            }
        }
        throw SerializationException("$serialName: value matches none of its branches")
    }
}
