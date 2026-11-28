package com.example.petstore.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record Error(
    @JsonProperty(required = true) Integer code, @JsonProperty(required = true) String message) {}
