package com.example.petstore.api

import com.example.petstore.models.UpdateProfileBody
import com.example.petstore.models.UpdateProfileResponse
import com.example.petstore.models.User
import okhttp3.Response

public interface UserAPI {
    /** POST /user */
    suspend fun createUser(
        body: User,
        options: RequestOptions,
    ): User

    /** POST /user */
    suspend fun createUserWithResponse(
        body: User,
        options: RequestOptions,
    ): APIResult<User>

    /** POST /user/createWithList */
    suspend fun createUsersWithListInput(
        body: List<User>,
        options: RequestOptions,
    ): User

    /** POST /user/createWithList */
    suspend fun createUsersWithListInputWithResponse(
        body: List<User>,
        options: RequestOptions,
    ): APIResult<User>

    /** GET /user/login */
    suspend fun loginUser(
        username: String?,
        password: String?,
        options: RequestOptions,
    ): String

    /** GET /user/login */
    suspend fun loginUserWithResponse(
        username: String?,
        password: String?,
        options: RequestOptions,
    ): APIResult<String>

    /** GET /user/logout */
    suspend fun logoutUser(options: RequestOptions)

    /** GET /user/logout */
    suspend fun logoutUserWithResponse(options: RequestOptions): Response

    /** GET /user/{username} */
    suspend fun getUserByName(
        username: String,
        options: RequestOptions,
    ): User

    /** GET /user/{username} */
    suspend fun getUserByNameWithResponse(
        username: String,
        options: RequestOptions,
    ): APIResult<User>

    /** PUT /user/{username} */
    suspend fun updateUser(
        username: String,
        body: User,
        options: RequestOptions,
    )

    /** PUT /user/{username} */
    suspend fun updateUserWithResponse(
        username: String,
        body: User,
        options: RequestOptions,
    ): Response

    /** DELETE /user/{username} */
    suspend fun deleteUser(
        username: String,
        options: RequestOptions,
    )

    /** DELETE /user/{username} */
    suspend fun deleteUserWithResponse(
        username: String,
        options: RequestOptions,
    ): Response

    /** POST /profile */
    suspend fun updateProfile(
        body: UpdateProfileBody,
        options: RequestOptions,
    ): UpdateProfileResponse

    /** POST /profile */
    suspend fun updateProfileWithResponse(
        body: UpdateProfileBody,
        options: RequestOptions,
    ): APIResult<UpdateProfileResponse>
}
