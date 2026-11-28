package com.example.petstore.api;

import com.example.petstore.model.UpdateProfileBody;
import com.example.petstore.model.UpdateProfileResponse;
import com.example.petstore.model.User;
import com.example.petstore.runtime.APIResult;
import com.example.petstore.runtime.RequestOptions;
import java.util.List;

public interface UserAPI {
  // POST /user
  User createUser(User body, RequestOptions options);

  default User createUser(User body) {
    return this.createUser(body, RequestOptions.defaults());
  }

  // POST /user
  APIResult<User> createUserWithResponse(User body, RequestOptions options);

  default APIResult<User> createUserWithResponse(User body) {
    return this.createUserWithResponse(body, RequestOptions.defaults());
  }

  // POST /user/createWithList
  User createUsersWithListInput(List<User> body, RequestOptions options);

  default User createUsersWithListInput(List<User> body) {
    return this.createUsersWithListInput(body, RequestOptions.defaults());
  }

  // POST /user/createWithList
  APIResult<User> createUsersWithListInputWithResponse(List<User> body, RequestOptions options);

  default APIResult<User> createUsersWithListInputWithResponse(List<User> body) {
    return this.createUsersWithListInputWithResponse(body, RequestOptions.defaults());
  }

  // GET /user/login
  String loginUser(String username, String password, RequestOptions options);

  default String loginUser(String username, String password) {
    return this.loginUser(username, password, RequestOptions.defaults());
  }

  default String loginUser() {
    return this.loginUser(null, null, RequestOptions.defaults());
  }

  // GET /user/login
  APIResult<String> loginUserWithResponse(String username, String password, RequestOptions options);

  default APIResult<String> loginUserWithResponse(String username, String password) {
    return this.loginUserWithResponse(username, password, RequestOptions.defaults());
  }

  default APIResult<String> loginUserWithResponse() {
    return this.loginUserWithResponse(null, null, RequestOptions.defaults());
  }

  // GET /user/logout
  void logoutUser(RequestOptions options);

  default void logoutUser() {
    this.logoutUser(RequestOptions.defaults());
  }

  // GET /user/logout
  APIResult<Void> logoutUserWithResponse(RequestOptions options);

  default APIResult<Void> logoutUserWithResponse() {
    return this.logoutUserWithResponse(RequestOptions.defaults());
  }

  // GET /user/{username}
  User getUserByName(String username, RequestOptions options);

  default User getUserByName(String username) {
    return this.getUserByName(username, RequestOptions.defaults());
  }

  // GET /user/{username}
  APIResult<User> getUserByNameWithResponse(String username, RequestOptions options);

  default APIResult<User> getUserByNameWithResponse(String username) {
    return this.getUserByNameWithResponse(username, RequestOptions.defaults());
  }

  // PUT /user/{username}
  void updateUser(String username, User body, RequestOptions options);

  default void updateUser(String username, User body) {
    this.updateUser(username, body, RequestOptions.defaults());
  }

  // PUT /user/{username}
  APIResult<Void> updateUserWithResponse(String username, User body, RequestOptions options);

  default APIResult<Void> updateUserWithResponse(String username, User body) {
    return this.updateUserWithResponse(username, body, RequestOptions.defaults());
  }

  // DELETE /user/{username}
  void deleteUser(String username, RequestOptions options);

  default void deleteUser(String username) {
    this.deleteUser(username, RequestOptions.defaults());
  }

  // DELETE /user/{username}
  APIResult<Void> deleteUserWithResponse(String username, RequestOptions options);

  default APIResult<Void> deleteUserWithResponse(String username) {
    return this.deleteUserWithResponse(username, RequestOptions.defaults());
  }

  // POST /profile
  UpdateProfileResponse updateProfile(UpdateProfileBody body, RequestOptions options);

  default UpdateProfileResponse updateProfile(UpdateProfileBody body) {
    return this.updateProfile(body, RequestOptions.defaults());
  }

  // POST /profile
  APIResult<UpdateProfileResponse> updateProfileWithResponse(
      UpdateProfileBody body, RequestOptions options);

  default APIResult<UpdateProfileResponse> updateProfileWithResponse(UpdateProfileBody body) {
    return this.updateProfileWithResponse(body, RequestOptions.defaults());
  }
}
