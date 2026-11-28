import Foundation

public enum CreateShapeBody: Codable {
  case circle(Circle)
  case rect(Rect)

  public init(from decoder: Decoder) throws {
    let container = try decoder.singleValueContainer()
    if let value = try? container.decode(Circle.self) {
      self = .circle(value)
      return
    }
    if let value = try? container.decode(Rect.self) {
      self = .rect(value)
      return
    }
    throw DecodingError.dataCorruptedError(
      in: container, debugDescription: "CreateShapeBody matches none of its branches")
  }

  public func encode(to encoder: Encoder) throws {
    var container = encoder.singleValueContainer()
    switch self {
    case .circle(let value):
      try container.encode(value)
    case .rect(let value):
      try container.encode(value)
    }
  }
}
