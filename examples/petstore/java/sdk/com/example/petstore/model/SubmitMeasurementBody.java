package com.example.petstore.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record SubmitMeasurementBody(@JsonProperty(required = true) Double value) {}
