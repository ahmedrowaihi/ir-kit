package com.example.petstore.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record SubmitTagsBody(@JsonProperty(required = true) List<String> tags) {}
