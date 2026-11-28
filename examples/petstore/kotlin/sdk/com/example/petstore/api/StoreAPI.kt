package com.example.petstore.api

import com.example.petstore.models.CreateShapeBody
import com.example.petstore.models.CreateShapeResponse
import com.example.petstore.models.Order
import com.example.petstore.models.SubmitMeasurementBody
import okhttp3.Response

public interface StoreAPI {
    /** GET /store/inventory */
    suspend fun getInventory(options: RequestOptions): Map<String, Int>

    /** GET /store/inventory */
    suspend fun getInventoryWithResponse(options: RequestOptions): APIResult<Map<String, Int>>

    /** POST /store/order */
    suspend fun placeOrder(
        body: Order,
        options: RequestOptions,
    ): Order

    /** POST /store/order */
    suspend fun placeOrderWithResponse(
        body: Order,
        options: RequestOptions,
    ): APIResult<Order>

    /** GET /store/order/{orderId} */
    suspend fun getOrderById(
        orderId: Long,
        options: RequestOptions,
    ): Order

    /** GET /store/order/{orderId} */
    suspend fun getOrderByIdWithResponse(
        orderId: Long,
        options: RequestOptions,
    ): APIResult<Order>

    /** DELETE /store/order/{orderId} */
    suspend fun deleteOrder(
        orderId: Long,
        options: RequestOptions,
    )

    /** DELETE /store/order/{orderId} */
    suspend fun deleteOrderWithResponse(
        orderId: Long,
        options: RequestOptions,
    ): Response

    /** POST /shapes */
    suspend fun createShape(
        body: CreateShapeBody,
        options: RequestOptions,
    ): CreateShapeResponse

    /** POST /shapes */
    suspend fun createShapeWithResponse(
        body: CreateShapeBody,
        options: RequestOptions,
    ): APIResult<CreateShapeResponse>

    /** POST /measurements */
    suspend fun submitMeasurement(
        body: SubmitMeasurementBody,
        options: RequestOptions,
    )

    /** POST /measurements */
    suspend fun submitMeasurementWithResponse(
        body: SubmitMeasurementBody,
        options: RequestOptions,
    ): Response
}
