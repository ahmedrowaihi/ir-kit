package com.example.petstore.api;

import com.example.petstore.model.ApiResponse;
import com.example.petstore.model.Error;
import com.example.petstore.model.FindPetsByStatusParamStatus;
import com.example.petstore.model.Pet;
import com.example.petstore.model.SubmitTagsBody;
import com.example.petstore.model.SubmitTagsResponse;
import com.example.petstore.runtime.APIClient;
import com.example.petstore.runtime.APIResult;
import com.example.petstore.runtime.MultipartFormBody;
import com.example.petstore.runtime.QueryStyle;
import com.example.petstore.runtime.RequestOptions;
import com.example.petstore.runtime.URLEncoding;
import com.fasterxml.jackson.core.type.TypeReference;
import java.net.http.HttpRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class HttpClientPetAPI implements PetAPI {
  private final APIClient client;

  public HttpClientPetAPI(APIClient client) {
    this.client = client;
  }

  @Override
  public Pet addPet(Pet body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Pet> addPetWithResponse(Pet body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public Pet updatePet(Pet body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("PUT", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Pet> updatePetWithResponse(Pet body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("PUT", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public List<Pet> findPetsByStatus(FindPetsByStatusParamStatus status, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "status", status);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "pet", "findByStatus"), query);
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<List<Pet>>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<List<Pet>> findPetsByStatusWithResponse(
      FindPetsByStatusParamStatus status, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "status", status);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "pet", "findByStatus"), query);
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<List<Pet>>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public List<Pet> findPetsByTags(List<String> tags, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addArray(query, "tags", tags, QueryStyle.FORM, true);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "pet", "findByTags"), query);
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<List<Pet>>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<List<Pet>> findPetsByTagsWithResponse(
      List<String> tags, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addArray(query, "tags", tags, QueryStyle.FORM, true);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "pet", "findByTags"), query);
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<List<Pet>>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public Pet getPetById(Long petId, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet", String.valueOf(petId));
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("api_key", "petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Pet> getPetByIdWithResponse(Long petId, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet", String.valueOf(petId));
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("api_key", "petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public Pet updatePetWithForm(Long petId, String name, String status, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "name", name);
    URLEncoding.addScalar(query, "status", status);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "pet", String.valueOf(petId)), query);
    var builder = HttpRequest.newBuilder();
    builder.method("POST", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Pet> updatePetWithFormWithResponse(
      Long petId, String name, String status, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "name", name);
    URLEncoding.addScalar(query, "status", status);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "pet", String.valueOf(petId)), query);
    var builder = HttpRequest.newBuilder();
    builder.method("POST", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<Pet>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public void deletePet(Long petId, String apiKey, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet", String.valueOf(petId));
    var builder = HttpRequest.newBuilder();
    if (apiKey != null) {
      builder.header("api_key", String.valueOf(apiKey));
    }
    builder.method("DELETE", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    client.executeVoid(builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Void> deletePetWithResponse(Long petId, String apiKey, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet", String.valueOf(petId));
    var builder = HttpRequest.newBuilder();
    if (apiKey != null) {
      builder.header("api_key", String.valueOf(apiKey));
    }
    builder.method("DELETE", HttpRequest.BodyPublishers.noBody());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeVoidWithResponse(
        builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public ApiResponse uploadFile(
      Long petId, String additionalMetadata, byte[] body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "additionalMetadata", additionalMetadata);
    var url =
        URLEncoding.withQuery(
            URLEncoding.path(baseUri, "pet", String.valueOf(petId), "uploadImage"), query);
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/octet-stream");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(body));
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<ApiResponse>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<ApiResponse> uploadFileWithResponse(
      Long petId, String additionalMetadata, byte[] body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "additionalMetadata", additionalMetadata);
    var url =
        URLEncoding.withQuery(
            URLEncoding.path(baseUri, "pet", String.valueOf(petId), "uploadImage"), query);
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/octet-stream");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(body));
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<ApiResponse>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public ApiResponse uploadPetDocument(
      Long petId, byte[] file, String title, String description, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet", String.valueOf(petId), "uploadDocument");
    var builder = HttpRequest.newBuilder();
    var form = new MultipartFormBody();
    if (file != null) {
      form.appendFile("file", "file", file, "application/octet-stream");
    }
    if (title != null) {
      form.appendText("title", String.valueOf(title));
    }
    if (description != null) {
      form.appendText("description", String.valueOf(description));
    }
    builder.header("Content-Type", form.contentType());
    builder.method("POST", form.build());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(builder, new TypeReference<ApiResponse>() {}, options);
  }

  @Override
  public APIResult<ApiResponse> uploadPetDocumentWithResponse(
      Long petId, byte[] file, String title, String description, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "pet", String.valueOf(petId), "uploadDocument");
    var builder = HttpRequest.newBuilder();
    var form = new MultipartFormBody();
    if (file != null) {
      form.appendFile("file", "file", file, "application/octet-stream");
    }
    if (title != null) {
      form.appendText("title", String.valueOf(title));
    }
    if (description != null) {
      form.appendText("description", String.valueOf(description));
    }
    builder.header("Content-Type", form.contentType());
    builder.method("POST", form.build());
    for (var scheme : List.of("petstore_auth")) {
      var auth = client.auth.get(scheme);
      if (auth != null) {
        url = auth.apply(builder, url);
      }
    }
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(builder, new TypeReference<ApiResponse>() {}, options);
  }

  @Override
  public SubmitTagsResponse submitTags(SubmitTagsBody body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "tags");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(builder, new TypeReference<SubmitTagsResponse>() {}, options);
  }

  @Override
  public APIResult<SubmitTagsResponse> submitTagsWithResponse(
      SubmitTagsBody body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "tags");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(builder, new TypeReference<SubmitTagsResponse>() {}, options);
  }
}
