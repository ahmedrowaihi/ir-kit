package com.example.petstore.api

import com.example.petstore.models.CreateShapeBody
import com.example.petstore.models.CreateShapeResponse
import com.example.petstore.models.Order
import com.example.petstore.models.SubmitMeasurementBody
import okhttp3.Response

/** GET /store/inventory */
public suspend fun StoreAPI.getInventory(): Map<String, Int> = this.getInventory(options = RequestOptions())

/** GET /store/inventory */
public suspend fun StoreAPI.getInventoryWithResponse(): APIResult<Map<String, Int>> =
    this.getInventoryWithResponse(options = RequestOptions())

/** POST /store/order */
public suspend fun StoreAPI.placeOrder(body: Order): Order = this.placeOrder(body = body, options = RequestOptions())

/** POST /store/order */
public suspend fun StoreAPI.placeOrderWithResponse(body: Order): APIResult<Order> =
    this.placeOrderWithResponse(body = body, options = RequestOptions())

/** GET /store/order/{orderId} */
public suspend fun StoreAPI.getOrderById(orderId: Long): Order = this.getOrderById(orderId = orderId, options = RequestOptions())

/** GET /store/order/{orderId} */
public suspend fun StoreAPI.getOrderByIdWithResponse(orderId: Long): APIResult<Order> =
    this.getOrderByIdWithResponse(orderId = orderId, options = RequestOptions())

/** DELETE /store/order/{orderId} */
public suspend fun StoreAPI.deleteOrder(orderId: Long) {
    this.deleteOrder(orderId = orderId, options = RequestOptions())
}

/** DELETE /store/order/{orderId} */
public suspend fun StoreAPI.deleteOrderWithResponse(orderId: Long): Response =
    this.deleteOrderWithResponse(orderId = orderId, options = RequestOptions())

/** POST /shapes */
public suspend fun StoreAPI.createShape(body: CreateShapeBody): CreateShapeResponse =
    this.createShape(body = body, options = RequestOptions())

/** POST /shapes */
public suspend fun StoreAPI.createShapeWithResponse(body: CreateShapeBody): APIResult<CreateShapeResponse> =
    this.createShapeWithResponse(body = body, options = RequestOptions())

/** POST /measurements */
public suspend fun StoreAPI.submitMeasurement(body: SubmitMeasurementBody) {
    this.submitMeasurement(body = body, options = RequestOptions())
}

/** POST /measurements */
public suspend fun StoreAPI.submitMeasurementWithResponse(body: SubmitMeasurementBody): Response =
    this.submitMeasurementWithResponse(body = body, options = RequestOptions())
