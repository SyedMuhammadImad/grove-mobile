import Foundation
import ActivityKit

struct GroveWidgetSnapshot: Codable {
  let day: String
  let today: Int
  let grown: Int
  let goal: Int
  let tree: String
  let sessionId: String?
  let startedAt: Double?
  let endsAt: Double?
  let targetAt: Double?
  let paused: Bool
}
struct GroveActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    let tree: String
    let endsAt: Date
    let paused: Bool
  }
  let sessionId: String
}
