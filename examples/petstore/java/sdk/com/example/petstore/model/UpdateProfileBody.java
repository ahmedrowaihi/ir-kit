package com.example.petstore.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record UpdateProfileBody(@JsonProperty(required = true) String name, String nickname) {}
