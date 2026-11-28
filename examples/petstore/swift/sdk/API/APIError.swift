import Foundation

public enum APIError: Error {
  case clientError(statusCode: Int, body: Data, payload: Any?)
  case serverError(statusCode: Int, body: Data, payload: Any?)
  case unexpectedStatus(statusCode: Int, body: Data, payload: Any?)
  case decodingFailed(Error)
  case transport(Error)
}
