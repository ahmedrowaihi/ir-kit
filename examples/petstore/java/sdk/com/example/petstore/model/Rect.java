package com.example.petstore.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record Rect(
    @JsonProperty(required = true) RectKind kind,
    @JsonProperty(required = true) Double width,
    @JsonProperty(required = true) Double height)
    implements CreateShapeBody {}
