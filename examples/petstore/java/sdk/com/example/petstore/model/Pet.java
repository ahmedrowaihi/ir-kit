package com.example.petstore.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record Pet(
    Long id,
    @JsonProperty(required = true) String name,
    Category category,
    @JsonProperty(required = true) List<String> photoUrls,
    List<Tag> tags,
    PetStatus status) {}
