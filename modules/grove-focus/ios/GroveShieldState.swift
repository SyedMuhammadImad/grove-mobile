import Foundation
import FamilyControls
import ManagedSettings

struct GroveGuardWindow: Codable {
  let id: String
  let name: String
  let days: [Int]
  let start: Int
  let end: Int
  let enabled: Bool
}

enum GroveShieldState {
  static let store = ManagedSettingsStore(named: ManagedSettingsStore.Name("grove.focus"))
  static func defaults() throws -> UserDefaults {
    guard let group = Bundle.main.object(forInfoDictionaryKey: "GroveAppGroup") as? String,
          group.hasPrefix("group."), let defaults = UserDefaults(suiteName: group) else {
      throw NSError(domain: "GroveFocus", code: 1, userInfo: [NSLocalizedDescriptionKey: "The shared focus container is not configured."])
    }
    return defaults
  }
  static func clear(_ defaults: UserDefaults) {
    defaults.removeObject(forKey: "sessionId")
    defaults.removeObject(forKey: "endsAt")
    refresh(defaults)
  }
  static func expire(_ defaults: UserDefaults) {
    if defaults.double(forKey: "endsAt") <= Date().timeIntervalSince1970 * 1000 {
      defaults.removeObject(forKey: "sessionId"); defaults.removeObject(forKey: "endsAt")
    }
    refresh(defaults)
  }
  static func windows(_ defaults: UserDefaults) -> [GroveGuardWindow] {
    guard let data = defaults.data(forKey: "windows"), let value = try? JSONDecoder().decode([GroveGuardWindow].self, from: data) else { return [] }
    return value
  }
  static func scheduled(_ defaults: UserDefaults, now: Date = Date()) -> Bool {
    let calendar = Calendar.current
    for window in windows(defaults) where window.enabled {
      for offset in [-1, 0] {
        guard let day = calendar.date(byAdding: .day, value: offset, to: calendar.startOfDay(for: now)),
              window.days.contains(calendar.component(.weekday, from: day) - 1),
              let start = calendar.date(bySettingHour: window.start / 60, minute: window.start % 60, second: 0, of: day),
              let endDay = window.end <= window.start ? calendar.date(byAdding: .day, value: 1, to: day) : day,
              let end = calendar.date(bySettingHour: window.end / 60, minute: window.end % 60, second: 0, of: endDay) else { continue }
        if now >= start && now < end { return true }
      }
    }
    return false
  }
  static func refresh(_ defaults: UserDefaults) {
    guard AuthorizationCenter.shared.authorizationStatus == .approved,
          defaults.double(forKey: "endsAt") > Date().timeIntervalSince1970 * 1000 || scheduled(defaults) else { store.clearAllSettings(); return }
    let chosen = selection(defaults)
    guard protectionReady(defaults) else { store.clearAllSettings(); return }
    if defaults.string(forKey: "mode") == "allowlist" {
      store.shield.applications = nil; store.shield.webDomains = nil
      // An empty channel is unprotected, never a request to shield every app or website.
      store.shield.applicationCategories = chosen.applicationTokens.isEmpty ? nil : .all(except: chosen.applicationTokens)
      store.shield.webDomainCategories = chosen.webDomainTokens.isEmpty ? nil : .all(except: chosen.webDomainTokens)
    } else {
      store.shield.applications = chosen.applicationTokens.isEmpty ? nil : chosen.applicationTokens
      store.shield.applicationCategories = chosen.categoryTokens.isEmpty ? nil : .specific(chosen.categoryTokens)
      store.shield.webDomains = chosen.webDomainTokens.isEmpty ? nil : chosen.webDomainTokens
      store.shield.webDomainCategories = nil
    }
  }
  static func selection(_ defaults: UserDefaults) -> FamilyActivitySelection {
    guard let data = defaults.data(forKey: "selection"), let selection = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) else { return FamilyActivitySelection() }
    return selection
  }
  static func count(_ selection: FamilyActivitySelection) -> Int {
    selection.applicationTokens.count + selection.categoryTokens.count + selection.webDomainTokens.count
  }
  static func protectionReady(_ defaults: UserDefaults) -> Bool {
    guard AuthorizationCenter.shared.authorizationStatus == .approved else { return false }
    let chosen = selection(defaults)
    guard count(chosen) > 0 else { return false }
    if defaults.string(forKey: "mode") == "allowlist" {
      return chosen.categoryTokens.isEmpty && chosen.applicationTokens.count <= 49 && chosen.webDomainTokens.count <= 49
    }
    return true
  }
}
