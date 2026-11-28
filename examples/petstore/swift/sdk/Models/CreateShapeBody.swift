import Foundation

public enum CreateShapeBody: Codable {
  case circle(Circle)
  case rect(Rect)

  public init(from decoder: Decoder) throws {
    let container = try decoder.singleValueContainer()
    if let keyed = try? decoder.container(keyedBy: CodingKeys.self) {
      if let tag = try? keyed.decode(String.self, forKey: .tag) {
        switch tag {
        case "circle":
          self = .circle(try container.decode(Circle.self))
          return
        case "rect":
          self = .rect(try container.decode(Rect.self))
          return
        default:
          break
        }
      }
    }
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

  enum CodingKeys: String, CodingKey {
    case tag = "kind"
  }
}
