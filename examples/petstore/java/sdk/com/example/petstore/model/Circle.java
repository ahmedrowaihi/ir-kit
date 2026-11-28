package com.example.petstore.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record Circle(
    @JsonProperty(required = true) CircleKind kind, @JsonProperty(required = true) Double radius)
    implements CreateShapeBody {}
