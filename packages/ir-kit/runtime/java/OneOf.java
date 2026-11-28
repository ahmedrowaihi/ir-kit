package dev.irkit.runtime;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.function.Function;

/** Decoding of generated oneOf types whose branches are not all records. */
public final class OneOf {
  private static final ObjectMapper MAPPER = ApiClient.defaultMapper();

  private OneOf() {}

  /** One branch: its discriminator value (or null), its type, and its wrapper. */
  public record Variant<T>(String tag, TypeReference<?> type, Function<Object, ? extends T> wrap) {}

  @SuppressWarnings("unchecked")
  public static <T, V> Variant<T> variant(
      String tag, TypeReference<V> type, Function<V, ? extends T> wrap) {
    return new Variant<>(
        tag, type, (Function<Object, ? extends T>) (Function<?, ? extends T>) wrap);
  }

  /** The branch the discriminator names, or else the first branch that decodes. */
  public static <T> T decode(JsonNode json, String discriminator, List<Variant<T>> variants) {
    if (discriminator != null && json.hasNonNull(discriminator)) {
      String tag = json.get(discriminator).asText();
      for (Variant<T> v : variants) {
        if (tag.equals(v.tag())) {
          return read(json, v);
        }
      }
    }
    for (Variant<T> v : variants) {
      try {
        return read(json, v);
      } catch (IllegalArgumentException e) {
        // try the next branch
      }
    }
    throw new IllegalArgumentException("value matches none of the oneOf branches");
  }

  private static <T> T read(JsonNode json, Variant<T> v) {
    return v.wrap().apply(MAPPER.convertValue(json, v.type()));
  }
}
