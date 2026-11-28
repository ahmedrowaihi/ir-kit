import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif
public struct APIResult<T> {
  public let body: T
  public let response: HTTPURLResponse

  public init(body: T, response: HTTPURLResponse) {
    self.body = body
    self.response = response
  }
}
