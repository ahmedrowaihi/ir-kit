package com.example.petstore.api

import com.example.petstore.models.UpdateProfileBody
import com.example.petstore.models.UpdateProfileResponse
import com.example.petstore.models.User
import okhttp3.Response

/** POST /user */
public suspend fun UserAPI.createUser(body: User): User = this.createUser(body = body, options = RequestOptions())

/** POST /user */
public suspend fun UserAPI.createUserWithResponse(body: User): APIResult<User> =
    this.createUserWithResponse(body = body, options = RequestOptions())

/** POST /user/createWithList */
public suspend fun UserAPI.createUsersWithListInput(body: List<User>): User =
    this.createUsersWithListInput(body = body, options = RequestOptions())

/** POST /user/createWithList */
public suspend fun UserAPI.createUsersWithListInputWithResponse(body: List<User>): APIResult<User> =
    this.createUsersWithListInputWithResponse(body = body, options = RequestOptions())

/** GET /user/login */
public suspend fun UserAPI.loginUser(
    username: String? = null,
    password: String? = null,
): String = this.loginUser(username = username, password = password, options = RequestOptions())

/** GET /user/login */
public suspend fun UserAPI.loginUserWithResponse(
    username: String? = null,
    password: String? = null,
): APIResult<String> = this.loginUserWithResponse(username = username, password = password, options = RequestOptions())

/** GET /user/logout */
public suspend fun UserAPI.logoutUser() {
    this.logoutUser(options = RequestOptions())
}

/** GET /user/logout */
public suspend fun UserAPI.logoutUserWithResponse(): Response = this.logoutUserWithResponse(options = RequestOptions())

/** GET /user/{username} */
public suspend fun UserAPI.getUserByName(username: String): User = this.getUserByName(username = username, options = RequestOptions())

/** GET /user/{username} */
public suspend fun UserAPI.getUserByNameWithResponse(username: String): APIResult<User> =
    this.getUserByNameWithResponse(username = username, options = RequestOptions())

/** PUT /user/{username} */
public suspend fun UserAPI.updateUser(
    username: String,
    body: User,
) {
    this.updateUser(username = username, body = body, options = RequestOptions())
}

/** PUT /user/{username} */
public suspend fun UserAPI.updateUserWithResponse(
    username: String,
    body: User,
): Response = this.updateUserWithResponse(username = username, body = body, options = RequestOptions())

/** DELETE /user/{username} */
public suspend fun UserAPI.deleteUser(username: String) {
    this.deleteUser(username = username, options = RequestOptions())
}

/** DELETE /user/{username} */
public suspend fun UserAPI.deleteUserWithResponse(username: String): Response =
    this.deleteUserWithResponse(username = username, options = RequestOptions())

/** POST /profile */
public suspend fun UserAPI.updateProfile(body: UpdateProfileBody): UpdateProfileResponse =
    this.updateProfile(body = body, options = RequestOptions())

/** POST /profile */
public suspend fun UserAPI.updateProfileWithResponse(body: UpdateProfileBody): APIResult<UpdateProfileResponse> =
    this.updateProfileWithResponse(body = body, options = RequestOptions())
