import Foundation

public enum APIError: Swift.Error {
  case clientError(statusCode: Int, body: Data, payload: Any?)
  case serverError(statusCode: Int, body: Data, payload: Any?)
  case unexpectedStatus(statusCode: Int, body: Data, payload: Any?)
  case decodingFailed(Swift.Error)
  case transport(Swift.Error)
}
