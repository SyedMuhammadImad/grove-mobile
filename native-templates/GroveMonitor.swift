import DeviceActivity
import Foundation

final class GroveMonitor: DeviceActivityMonitor {
  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    guard activity.rawValue.hasPrefix("grove.guard."), let defaults = try? GroveShieldState.defaults() else { return }
    GroveShieldState.expire(defaults)
  }
  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    guard activity.rawValue == "grove.focus" || activity.rawValue.hasPrefix("grove.guard."), let defaults = try? GroveShieldState.defaults() else { return }
    // A delayed callback for an old session must not clear a newer session's shields.
    GroveShieldState.expire(defaults)
  }
}
