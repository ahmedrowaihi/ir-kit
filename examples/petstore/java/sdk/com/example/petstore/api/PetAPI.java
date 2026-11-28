package com.example.petstore.api;

import com.example.petstore.model.ApiResponse;
import com.example.petstore.model.FindPetsByStatusParamStatus;
import com.example.petstore.model.Pet;
import com.example.petstore.model.SubmitTagsBody;
import com.example.petstore.model.SubmitTagsResponse;
import com.example.petstore.runtime.APIResult;
import com.example.petstore.runtime.RequestOptions;
import java.util.List;

public interface PetAPI {
  // POST /pet
  Pet addPet(Pet body, RequestOptions options);

  default Pet addPet(Pet body) {
    return this.addPet(body, RequestOptions.defaults());
  }

  // POST /pet
  APIResult<Pet> addPetWithResponse(Pet body, RequestOptions options);

  default APIResult<Pet> addPetWithResponse(Pet body) {
    return this.addPetWithResponse(body, RequestOptions.defaults());
  }

  // PUT /pet
  Pet updatePet(Pet body, RequestOptions options);

  default Pet updatePet(Pet body) {
    return this.updatePet(body, RequestOptions.defaults());
  }

  // PUT /pet
  APIResult<Pet> updatePetWithResponse(Pet body, RequestOptions options);

  default APIResult<Pet> updatePetWithResponse(Pet body) {
    return this.updatePetWithResponse(body, RequestOptions.defaults());
  }

  // GET /pet/findByStatus
  List<Pet> findPetsByStatus(FindPetsByStatusParamStatus status, RequestOptions options);

  default List<Pet> findPetsByStatus(FindPetsByStatusParamStatus status) {
    return this.findPetsByStatus(status, RequestOptions.defaults());
  }

  // GET /pet/findByStatus
  APIResult<List<Pet>> findPetsByStatusWithResponse(
      FindPetsByStatusParamStatus status, RequestOptions options);

  default APIResult<List<Pet>> findPetsByStatusWithResponse(FindPetsByStatusParamStatus status) {
    return this.findPetsByStatusWithResponse(status, RequestOptions.defaults());
  }

  // GET /pet/findByTags
  List<Pet> findPetsByTags(List<String> tags, RequestOptions options);

  default List<Pet> findPetsByTags(List<String> tags) {
    return this.findPetsByTags(tags, RequestOptions.defaults());
  }

  // GET /pet/findByTags
  APIResult<List<Pet>> findPetsByTagsWithResponse(List<String> tags, RequestOptions options);

  default APIResult<List<Pet>> findPetsByTagsWithResponse(List<String> tags) {
    return this.findPetsByTagsWithResponse(tags, RequestOptions.defaults());
  }

  // GET /pet/{petId}
  Pet getPetById(Long petId, RequestOptions options);

  default Pet getPetById(Long petId) {
    return this.getPetById(petId, RequestOptions.defaults());
  }

  // GET /pet/{petId}
  APIResult<Pet> getPetByIdWithResponse(Long petId, RequestOptions options);

  default APIResult<Pet> getPetByIdWithResponse(Long petId) {
    return this.getPetByIdWithResponse(petId, RequestOptions.defaults());
  }

  // POST /pet/{petId}
  Pet updatePetWithForm(Long petId, String name, String status, RequestOptions options);

  default Pet updatePetWithForm(Long petId, String name, String status) {
    return this.updatePetWithForm(petId, name, status, RequestOptions.defaults());
  }

  default Pet updatePetWithForm(Long petId) {
    return this.updatePetWithForm(petId, null, null, RequestOptions.defaults());
  }

  // POST /pet/{petId}
  APIResult<Pet> updatePetWithFormWithResponse(
      Long petId, String name, String status, RequestOptions options);

  default APIResult<Pet> updatePetWithFormWithResponse(Long petId, String name, String status) {
    return this.updatePetWithFormWithResponse(petId, name, status, RequestOptions.defaults());
  }

  default APIResult<Pet> updatePetWithFormWithResponse(Long petId) {
    return this.updatePetWithFormWithResponse(petId, null, null, RequestOptions.defaults());
  }

  // DELETE /pet/{petId}
  void deletePet(Long petId, String apiKey, RequestOptions options);

  default void deletePet(Long petId, String apiKey) {
    this.deletePet(petId, apiKey, RequestOptions.defaults());
  }

  default void deletePet(Long petId) {
    this.deletePet(petId, null, RequestOptions.defaults());
  }

  // DELETE /pet/{petId}
  APIResult<Void> deletePetWithResponse(Long petId, String apiKey, RequestOptions options);

  default APIResult<Void> deletePetWithResponse(Long petId, String apiKey) {
    return this.deletePetWithResponse(petId, apiKey, RequestOptions.defaults());
  }

  default APIResult<Void> deletePetWithResponse(Long petId) {
    return this.deletePetWithResponse(petId, null, RequestOptions.defaults());
  }

  // POST /pet/{petId}/uploadImage
  ApiResponse uploadFile(
      Long petId, String additionalMetadata, byte[] body, RequestOptions options);

  default ApiResponse uploadFile(Long petId, String additionalMetadata, byte[] body) {
    return this.uploadFile(petId, additionalMetadata, body, RequestOptions.defaults());
  }

  default ApiResponse uploadFile(Long petId, byte[] body) {
    return this.uploadFile(petId, null, body, RequestOptions.defaults());
  }

  // POST /pet/{petId}/uploadImage
  APIResult<ApiResponse> uploadFileWithResponse(
      Long petId, String additionalMetadata, byte[] body, RequestOptions options);

  default APIResult<ApiResponse> uploadFileWithResponse(
      Long petId, String additionalMetadata, byte[] body) {
    return this.uploadFileWithResponse(petId, additionalMetadata, body, RequestOptions.defaults());
  }

  default APIResult<ApiResponse> uploadFileWithResponse(Long petId, byte[] body) {
    return this.uploadFileWithResponse(petId, null, body, RequestOptions.defaults());
  }

  // POST /pet/{petId}/uploadDocument
  ApiResponse uploadPetDocument(
      Long petId, byte[] file, String title, String description, RequestOptions options);

  default ApiResponse uploadPetDocument(Long petId, byte[] file, String title, String description) {
    return this.uploadPetDocument(petId, file, title, description, RequestOptions.defaults());
  }

  // POST /pet/{petId}/uploadDocument
  APIResult<ApiResponse> uploadPetDocumentWithResponse(
      Long petId, byte[] file, String title, String description, RequestOptions options);

  default APIResult<ApiResponse> uploadPetDocumentWithResponse(
      Long petId, byte[] file, String title, String description) {
    return this.uploadPetDocumentWithResponse(
        petId, file, title, description, RequestOptions.defaults());
  }

  // POST /tags
  SubmitTagsResponse submitTags(SubmitTagsBody body, RequestOptions options);

  default SubmitTagsResponse submitTags(SubmitTagsBody body) {
    return this.submitTags(body, RequestOptions.defaults());
  }

  // POST /tags
  APIResult<SubmitTagsResponse> submitTagsWithResponse(SubmitTagsBody body, RequestOptions options);

  default APIResult<SubmitTagsResponse> submitTagsWithResponse(SubmitTagsBody body) {
    return this.submitTagsWithResponse(body, RequestOptions.defaults());
  }
}
