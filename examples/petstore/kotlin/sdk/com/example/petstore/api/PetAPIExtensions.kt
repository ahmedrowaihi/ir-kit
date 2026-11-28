package com.example.petstore.api

import com.example.petstore.models.ApiResponse
import com.example.petstore.models.FindPetsByStatusParamStatus
import com.example.petstore.models.Pet
import com.example.petstore.models.SubmitTagsBody
import com.example.petstore.models.SubmitTagsResponse
import okhttp3.Response

/** POST /pet */
public suspend fun PetAPI.addPet(body: Pet): Pet = this.addPet(body = body, options = RequestOptions())

/** POST /pet */
public suspend fun PetAPI.addPetWithResponse(body: Pet): APIResult<Pet> = this.addPetWithResponse(body = body, options = RequestOptions())

/** PUT /pet */
public suspend fun PetAPI.updatePet(body: Pet): Pet = this.updatePet(body = body, options = RequestOptions())

/** PUT /pet */
public suspend fun PetAPI.updatePetWithResponse(body: Pet): APIResult<Pet> =
    this.updatePetWithResponse(body = body, options = RequestOptions())

/** GET /pet/findByStatus */
public suspend fun PetAPI.findPetsByStatus(status: FindPetsByStatusParamStatus): List<Pet> =
    this.findPetsByStatus(status = status, options = RequestOptions())

/** GET /pet/findByStatus */
public suspend fun PetAPI.findPetsByStatusWithResponse(status: FindPetsByStatusParamStatus): APIResult<List<Pet>> =
    this.findPetsByStatusWithResponse(status = status, options = RequestOptions())

/** GET /pet/findByTags */
public suspend fun PetAPI.findPetsByTags(tags: List<String>): List<Pet> = this.findPetsByTags(tags = tags, options = RequestOptions())

/** GET /pet/findByTags */
public suspend fun PetAPI.findPetsByTagsWithResponse(tags: List<String>): APIResult<List<Pet>> =
    this.findPetsByTagsWithResponse(tags = tags, options = RequestOptions())

/** GET /pet/{petId} */
public suspend fun PetAPI.getPetById(petId: Long): Pet = this.getPetById(petId = petId, options = RequestOptions())

/** GET /pet/{petId} */
public suspend fun PetAPI.getPetByIdWithResponse(petId: Long): APIResult<Pet> =
    this.getPetByIdWithResponse(petId = petId, options = RequestOptions())

/** POST /pet/{petId} */
public suspend fun PetAPI.updatePetWithForm(
    petId: Long,
    name: String? = null,
    status: String? = null,
): Pet = this.updatePetWithForm(petId = petId, name = name, status = status, options = RequestOptions())

/** POST /pet/{petId} */
public suspend fun PetAPI.updatePetWithFormWithResponse(
    petId: Long,
    name: String? = null,
    status: String? = null,
): APIResult<Pet> = this.updatePetWithFormWithResponse(petId = petId, name = name, status = status, options = RequestOptions())

/** DELETE /pet/{petId} */
public suspend fun PetAPI.deletePet(
    petId: Long,
    apiKey: String? = null,
) {
    this.deletePet(petId = petId, apiKey = apiKey, options = RequestOptions())
}

/** DELETE /pet/{petId} */
public suspend fun PetAPI.deletePetWithResponse(
    petId: Long,
    apiKey: String? = null,
): Response = this.deletePetWithResponse(petId = petId, apiKey = apiKey, options = RequestOptions())

/** POST /pet/{petId}/uploadImage */
public suspend fun PetAPI.uploadFile(
    petId: Long,
    additionalMetadata: String? = null,
    body: ByteArray,
): ApiResponse = this.uploadFile(petId = petId, additionalMetadata = additionalMetadata, body = body, options = RequestOptions())

/** POST /pet/{petId}/uploadImage */
public suspend fun PetAPI.uploadFileWithResponse(
    petId: Long,
    additionalMetadata: String? = null,
    body: ByteArray,
): APIResult<ApiResponse> =
    this.uploadFileWithResponse(petId = petId, additionalMetadata = additionalMetadata, body = body, options = RequestOptions())

/** POST /pet/{petId}/uploadDocument */
public suspend fun PetAPI.uploadPetDocument(
    petId: Long,
    file: ByteArray,
    title: String? = null,
    description: String? = null,
): ApiResponse = this.uploadPetDocument(petId = petId, file = file, title = title, description = description, options = RequestOptions())

/** POST /pet/{petId}/uploadDocument */
public suspend fun PetAPI.uploadPetDocumentWithResponse(
    petId: Long,
    file: ByteArray,
    title: String? = null,
    description: String? = null,
): APIResult<ApiResponse> =
    this.uploadPetDocumentWithResponse(petId = petId, file = file, title = title, description = description, options = RequestOptions())

/** POST /tags */
public suspend fun PetAPI.submitTags(body: SubmitTagsBody): SubmitTagsResponse = this.submitTags(body = body, options = RequestOptions())

/** POST /tags */
public suspend fun PetAPI.submitTagsWithResponse(body: SubmitTagsBody): APIResult<SubmitTagsResponse> =
    this.submitTagsWithResponse(body = body, options = RequestOptions())
