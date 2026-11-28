package com.example.petstore.api;

import com.example.petstore.model.Error;
import com.example.petstore.model.UpdateProfileBody;
import com.example.petstore.model.UpdateProfileResponse;
import com.example.petstore.model.User;
import com.example.petstore.runtime.APIClient;
import com.example.petstore.runtime.APIResult;
import com.example.petstore.runtime.RequestOptions;
import com.example.petstore.runtime.URLEncoding;
import com.fasterxml.jackson.core.type.TypeReference;
import java.net.http.HttpRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class HttpClientUserAPI implements UserAPI {
  private final APIClient client;

  public HttpClientUserAPI(APIClient client) {
    this.client = client;
  }

  @Override
  public User createUser(User body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<User>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<User> createUserWithResponse(User body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<User>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public User createUsersWithListInput(List<User> body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", "createWithList");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<User>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<User> createUsersWithListInputWithResponse(
      List<User> body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", "createWithList");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<User>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public String loginUser(String username, String password, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "username", username);
    URLEncoding.addScalar(query, "password", password);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "user", "login"), query);
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<String>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<String> loginUserWithResponse(
      String username, String password, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var query = new ArrayList<String>();
    URLEncoding.addScalar(query, "username", username);
    URLEncoding.addScalar(query, "password", password);
    var url = URLEncoding.withQuery(URLEncoding.path(baseUri, "user", "login"), query);
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<String>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public void logoutUser(RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", "logout");
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    client.executeVoid(builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Void> logoutUserWithResponse(RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", "logout");
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeVoidWithResponse(
        builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public User getUserByName(String username, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", String.valueOf(username));
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(
        builder,
        new TypeReference<User>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<User> getUserByNameWithResponse(String username, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", String.valueOf(username));
    var builder = HttpRequest.newBuilder();
    builder.method("GET", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder,
        new TypeReference<User>() {},
        options,
        Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public void updateUser(String username, User body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", String.valueOf(username));
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("PUT", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    client.executeVoid(builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Void> updateUserWithResponse(
      String username, User body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", String.valueOf(username));
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("PUT", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeVoidWithResponse(
        builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public void deleteUser(String username, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", String.valueOf(username));
    var builder = HttpRequest.newBuilder();
    builder.method("DELETE", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    client.executeVoid(builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public APIResult<Void> deleteUserWithResponse(String username, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "user", String.valueOf(username));
    var builder = HttpRequest.newBuilder();
    builder.method("DELETE", HttpRequest.BodyPublishers.noBody());
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeVoidWithResponse(
        builder, options, Map.of("default", new TypeReference<Error>() {}));
  }

  @Override
  public UpdateProfileResponse updateProfile(UpdateProfileBody body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "profile");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.execute(builder, new TypeReference<UpdateProfileResponse>() {}, options);
  }

  @Override
  public APIResult<UpdateProfileResponse> updateProfileWithResponse(
      UpdateProfileBody body, RequestOptions options) {
    var client = options.client() != null ? options.client() : this.client;
    var baseUri = options.baseUri() != null ? options.baseUri() : client.baseUri;
    var url = URLEncoding.path(baseUri, "profile");
    var builder = HttpRequest.newBuilder();
    builder.header("Content-Type", "application/json");
    builder.method("POST", HttpRequest.BodyPublishers.ofByteArray(client.encode(body)));
    builder.uri(url);
    for (var header : options.headers().entrySet()) {
      builder.header(header.getKey(), header.getValue());
    }
    return client.executeWithResponse(
        builder, new TypeReference<UpdateProfileResponse>() {}, options);
  }
}
