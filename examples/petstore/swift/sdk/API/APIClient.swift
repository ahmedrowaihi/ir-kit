import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif
public final class APIClient {
  public let baseURL: URL
  public let session: URLSession
  public let decoder: JSONDecoder
  public let encoder: JSONEncoder
  public let interceptors: APIInterceptors
  public var auth: [String: Auth] = [:]

  public init(
    baseURL: URL,
    session: URLSession = .shared,
    decoder: JSONDecoder = JSONDecoder(),
    encoder: JSONEncoder = JSONEncoder()
  ) {
    self.baseURL = baseURL
    self.session = session
    self.decoder = decoder
    self.encoder = encoder
    self.interceptors = APIInterceptors()
  }

  public func execute<T: Decodable>(
    _ request: URLRequest,
    as type: T.Type,
    extraInterceptors: [(URLRequest) async throws -> URLRequest] = [],
    responseValidator: ((Data, HTTPURLResponse) async throws -> Void)? = nil,
    responseTransformer: ((Data) async throws -> Data)? = nil,
    errorTypes: [(String, any Decodable.Type)] = []
  ) async throws -> T {
    let (data, httpResponse) = try await sendAndDispatch(
      request, extraInterceptors: extraInterceptors, errorTypes: errorTypes)
    if let validator = responseValidator {
      try await validator(data, httpResponse)
    }
    var body = data
    if let transformer = responseTransformer {
      body = try await transformer(data)
    }
    do {
      return try decoder.decode(T.self, from: body)
    } catch {
      throw APIError.decodingFailed(error)
    }
  }

  public func execute(
    _ request: URLRequest,
    extraInterceptors: [(URLRequest) async throws -> URLRequest] = [],
    responseValidator: ((Data, HTTPURLResponse) async throws -> Void)? = nil,
    errorTypes: [(String, any Decodable.Type)] = []
  ) async throws {
    let (data, httpResponse) = try await sendAndDispatch(
      request, extraInterceptors: extraInterceptors, errorTypes: errorTypes)
    if let validator = responseValidator {
      try await validator(data, httpResponse)
    }
  }

  public func executeWithResponse<T: Decodable>(
    _ request: URLRequest,
    as type: T.Type,
    extraInterceptors: [(URLRequest) async throws -> URLRequest] = [],
    responseValidator: ((Data, HTTPURLResponse) async throws -> Void)? = nil,
    responseTransformer: ((Data) async throws -> Data)? = nil,
    errorTypes: [(String, any Decodable.Type)] = []
  ) async throws -> APIResult<T> {
    let (data, httpResponse) = try await sendAndDispatch(
      request, extraInterceptors: extraInterceptors, errorTypes: errorTypes)
    if let validator = responseValidator {
      try await validator(data, httpResponse)
    }
    var body = data
    if let transformer = responseTransformer {
      body = try await transformer(data)
    }
    do {
      let value = try decoder.decode(T.self, from: body)
      return APIResult(body: value, response: httpResponse)
    } catch {
      throw APIError.decodingFailed(error)
    }
  }

  public func executeWithResponse(
    _ request: URLRequest,
    extraInterceptors: [(URLRequest) async throws -> URLRequest] = [],
    responseValidator: ((Data, HTTPURLResponse) async throws -> Void)? = nil,
    errorTypes: [(String, any Decodable.Type)] = []
  ) async throws -> HTTPURLResponse {
    let (data, httpResponse) = try await sendAndDispatch(
      request, extraInterceptors: extraInterceptors, errorTypes: errorTypes)
    if let validator = responseValidator {
      try await validator(data, httpResponse)
    }
    return httpResponse
  }

  public func executeRaw(
    _ request: URLRequest,
    extraInterceptors: [(URLRequest) async throws -> URLRequest] = [],
    responseValidator: ((Data, HTTPURLResponse) async throws -> Void)? = nil,
    responseTransformer: ((Data) async throws -> Data)? = nil,
    errorTypes: [(String, any Decodable.Type)] = []
  ) async throws -> (Data, HTTPURLResponse) {
    let (data, httpResponse) = try await sendAndDispatch(
      request, extraInterceptors: extraInterceptors, errorTypes: errorTypes)
    if let validator = responseValidator {
      try await validator(data, httpResponse)
    }
    var body = data
    if let transformer = responseTransformer {
      body = try await transformer(data)
    }
    return (body, httpResponse)
  }

  private func sendAndDispatch(
    _ request: URLRequest,
    extraInterceptors: [(URLRequest) async throws -> URLRequest],
    errorTypes: [(String, any Decodable.Type)]
  ) async throws -> (Data, HTTPURLResponse) {
    var req = request
    for interceptor in interceptors.request {
      req = try await interceptor(req)
    }
    for interceptor in extraInterceptors {
      req = try await interceptor(req)
    }
    let (data, response) = try await session.data(for: req)
    guard let httpResponse = response as? HTTPURLResponse else {
      throw APIError.transport(URLError(.badServerResponse))
    }
    switch httpResponse.statusCode {
    case 200..<300:
      return (data, httpResponse)
    case 400..<500:
      throw APIError.clientError(
        statusCode: httpResponse.statusCode, body: data,
        payload: errorPayload(errorTypes, httpResponse.statusCode, data)
      )
    case 500..<600:
      throw APIError.serverError(
        statusCode: httpResponse.statusCode, body: data,
        payload: errorPayload(errorTypes, httpResponse.statusCode, data)
      )
    default:
      throw APIError.unexpectedStatus(
        statusCode: httpResponse.statusCode, body: data,
        payload: errorPayload(errorTypes, httpResponse.statusCode, data)
      )
    }
  }

  private func errorPayload(
    _ errorTypes: [(String, any Decodable.Type)],
    _ statusCode: Int,
    _ data: Data
  ) -> Any? {
    for key in ["\(statusCode)", "\(statusCode / 100)XX", "default"] {
      for entry in errorTypes {
        if entry.0 == key {
          return try? decoder.decode(entry.1, from: data)
        }
      }
    }
    return nil
  }
}
