package com.example.petstore.runtime;

import java.net.http.HttpResponse;

public record APIResult<T>(T body, HttpResponse<byte[]> response) {}
