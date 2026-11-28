package com.example.petstore.api

import com.example.petstore.models.ApiResponse
import com.example.petstore.models.FindPetsByStatusParamStatus
import com.example.petstore.models.Pet
import com.example.petstore.models.SubmitTagsBody
import com.example.petstore.models.SubmitTagsResponse
import okhttp3.Response

public interface PetAPI {
    /** POST /pet */
    suspend fun addPet(
        body: Pet,
        options: RequestOptions,
    ): Pet

    /** POST /pet */
    suspend fun addPetWithResponse(
        body: Pet,
        options: RequestOptions,
    ): APIResult<Pet>

    /** PUT /pet */
    suspend fun updatePet(
        body: Pet,
        options: RequestOptions,
    ): Pet

    /** PUT /pet */
    suspend fun updatePetWithResponse(
        body: Pet,
        options: RequestOptions,
    ): APIResult<Pet>

    /** GET /pet/findByStatus */
    suspend fun findPetsByStatus(
        status: FindPetsByStatusParamStatus,
        options: RequestOptions,
    ): List<Pet>

    /** GET /pet/findByStatus */
    suspend fun findPetsByStatusWithResponse(
        status: FindPetsByStatusParamStatus,
        options: RequestOptions,
    ): APIResult<List<Pet>>

    /** GET /pet/findByTags */
    suspend fun findPetsByTags(
        tags: List<String>,
        options: RequestOptions,
    ): List<Pet>

    /** GET /pet/findByTags */
    suspend fun findPetsByTagsWithResponse(
        tags: List<String>,
        options: RequestOptions,
    ): APIResult<List<Pet>>

    /** GET /pet/{petId} */
    suspend fun getPetById(
        petId: Long,
        options: RequestOptions,
    ): Pet

    /** GET /pet/{petId} */
    suspend fun getPetByIdWithResponse(
        petId: Long,
        options: RequestOptions,
    ): APIResult<Pet>

    /** POST /pet/{petId} */
    suspend fun updatePetWithForm(
        petId: Long,
        name: String?,
        status: String?,
        options: RequestOptions,
    ): Pet

    /** POST /pet/{petId} */
    suspend fun updatePetWithFormWithResponse(
        petId: Long,
        name: String?,
        status: String?,
        options: RequestOptions,
    ): APIResult<Pet>

    /** DELETE /pet/{petId} */
    suspend fun deletePet(
        petId: Long,
        apiKey: String?,
        options: RequestOptions,
    )

    /** DELETE /pet/{petId} */
    suspend fun deletePetWithResponse(
        petId: Long,
        apiKey: String?,
        options: RequestOptions,
    ): Response

    /** POST /pet/{petId}/uploadImage */
    suspend fun uploadFile(
        petId: Long,
        additionalMetadata: String?,
        body: ByteArray,
        options: RequestOptions,
    ): ApiResponse

    /** POST /pet/{petId}/uploadImage */
    suspend fun uploadFileWithResponse(
        petId: Long,
        additionalMetadata: String?,
        body: ByteArray,
        options: RequestOptions,
    ): APIResult<ApiResponse>

    /** POST /pet/{petId}/uploadDocument */
    suspend fun uploadPetDocument(
        petId: Long,
        file: ByteArray,
        title: String?,
        description: String?,
        options: RequestOptions,
    ): ApiResponse

    /** POST /pet/{petId}/uploadDocument */
    suspend fun uploadPetDocumentWithResponse(
        petId: Long,
        file: ByteArray,
        title: String?,
        description: String?,
        options: RequestOptions,
    ): APIResult<ApiResponse>

    /** POST /tags */
    suspend fun submitTags(
        body: SubmitTagsBody,
        options: RequestOptions,
    ): SubmitTagsResponse

    /** POST /tags */
    suspend fun submitTagsWithResponse(
        body: SubmitTagsBody,
        options: RequestOptions,
    ): APIResult<SubmitTagsResponse>
}
