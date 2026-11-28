package com.example.petstoreapp;

import com.example.petstore.api.HttpClientPetAPI;
import com.example.petstore.api.PetAPI;
import com.example.petstore.model.ApiResponse;
import com.example.petstore.model.Error;
import com.example.petstore.model.FindPetsByStatusParamStatus;
import com.example.petstore.model.Pet;
import com.example.petstore.model.PetStatus;
import com.example.petstore.runtime.APIClient;
import com.example.petstore.runtime.APIError;
import com.example.petstore.runtime.APIKeyLocation;
import com.example.petstore.runtime.APIResult;
import com.example.petstore.runtime.Auth;
import com.example.petstore.runtime.RequestOptions;
import java.net.URI;
import java.time.Duration;
import java.util.List;

/** The same calls as the Go, Kotlin and Swift examples, against the generated Java SDK. */
public final class Main {
  /** The single shared API client. Per-call options can override its base URI, headers etc. */
  static final APIClient CLIENT = new APIClient(URI.create("https://petstore3.swagger.io/api/v3/"));

  static final PetAPI PETS = new HttpClientPetAPI(CLIENT);

  private Main() {}

  static Pet create() {
    return PETS.addPet(new Pet(null, "Rex", null, List.of(), null, PetStatus.AVAILABLE));
  }

  static Pet read(long id) {
    return PETS.getPetById(id);
  }

  static Pet update(Pet pet) {
    return PETS.updatePet(pet);
  }

  static void delete(long id) {
    PETS.deletePet(id);
  }

  static List<Pet> listAvailable() {
    return PETS.findPetsByStatus(FindPetsByStatusParamStatus.AVAILABLE);
  }

  static void configureBearerAuth(String token) {
    CLIENT.auth.put("petstore_auth", new Auth.Bearer(token));
  }

  static void configureApiKey(String key) {
    CLIENT.auth.put("api_key", new Auth.ApiKey("X-API-Key", key, APIKeyLocation.HEADER));
  }

  static ApiResponse uploadDocument(long petId, byte[] file) {
    return PETS.uploadPetDocument(petId, file, null, null);
  }

  static void readWithErrorHandling(long id) {
    try {
      PETS.getPetById(id);
    } catch (APIError e) {
      Error payload = e.payload(Error.class);
      if (e.statusCode() == 404) {
        System.out.println("not found: " + (payload == null ? "" : payload.message()));
      } else {
        System.out.println("http " + e.statusCode());
      }
    }
  }

  static Pet readFromStaging(long id) {
    return PETS.getPetById(
        id,
        RequestOptions.defaults().withBaseUri(URI.create("https://staging.example.com/api/v3/")));
  }

  static Pet readWithCustomHeader(long id, String traceId) {
    return PETS.getPetById(id, RequestOptions.defaults().withHeader("X-Trace-Id", traceId));
  }

  static APIResult<Pet> readWithHeaders(long id) {
    return PETS.getPetByIdWithResponse(id);
  }

  static Pet readWithTimeout(long id, Duration timeout) {
    return PETS.getPetById(id, RequestOptions.defaults().withTimeout(timeout));
  }

  static Pet readWithRuntimeValidation(long id) {
    return PETS.getPetById(
        id,
        RequestOptions.defaults()
            .withResponseValidator(
                (body, response) -> {
                  String contentType = response.headers().firstValue("Content-Type").orElse("");
                  if (body.length == 0 || !contentType.contains("json")) {
                    throw new IllegalStateException("not JSON: " + contentType);
                  }
                }));
  }

  static void installLoggingInterceptor() {
    CLIENT.interceptors.request.add(
        request -> {
          System.out.println("→ " + request.build().uri());
          return request;
        });
  }

  public static void main(String[] args) {
    System.out.println("read pet 10: " + read(10).name());
    APIResult<Pet> result = readWithHeaders(10);
    System.out.println(
        "readWithHeaders: id="
            + result.body().id()
            + ", content-type="
            + result.response().headers().firstValue("content-type").orElse(""));
    readWithErrorHandling(-1);
  }
}
