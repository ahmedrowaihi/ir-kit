import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif
public protocol StoreAPI {
  /// GET /store/inventory
  func getInventory(options: RequestOptions) async throws -> [String: Int32]

  /// GET /store/inventory
  func getInventoryWithResponse(
    options: RequestOptions
  ) async throws -> APIResult<[String: Int32]>

  /// POST /store/order
  func placeOrder(body: Order, options: RequestOptions) async throws -> Order

  /// POST /store/order
  func placeOrderWithResponse(
    body: Order,
    options: RequestOptions
  ) async throws -> APIResult<Order>

  /// GET /store/order/{orderId}
  func getOrderById(orderId: Int64, options: RequestOptions) async throws -> Order

  /// GET /store/order/{orderId}
  func getOrderByIdWithResponse(
    orderId: Int64,
    options: RequestOptions
  ) async throws -> APIResult<Order>

  /// DELETE /store/order/{orderId}
  func deleteOrder(orderId: Int64, options: RequestOptions) async throws

  /// DELETE /store/order/{orderId}
  func deleteOrderWithResponse(
    orderId: Int64,
    options: RequestOptions
  ) async throws -> HTTPURLResponse

  /// POST /shapes
  func createShape(
    body: CreateShapeBody,
    options: RequestOptions
  ) async throws -> CreateShapeResponse

  /// POST /shapes
  func createShapeWithResponse(
    body: CreateShapeBody,
    options: RequestOptions
  ) async throws -> APIResult<CreateShapeResponse>

  /// POST /measurements
  func submitMeasurement(body: SubmitMeasurementBody, options: RequestOptions) async throws

  /// POST /measurements
  func submitMeasurementWithResponse(
    body: SubmitMeasurementBody,
    options: RequestOptions
  ) async throws -> HTTPURLResponse
}
