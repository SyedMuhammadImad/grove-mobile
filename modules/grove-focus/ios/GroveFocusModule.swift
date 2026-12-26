import ExpoModulesCore
import Foundation
import FamilyControls
import DeviceActivity
import ManagedSettings
import SwiftUI
import UIKit

public final class GroveFocusModule: Module {
  private let activity = DeviceActivityName("grove.focus")
  private var pickerOpen = false
  public func definition() -> ModuleDefinition {
    Name("GroveFocus")
    AsyncFunction("getStatus") { () async throws -> [String: Any] in
      return try await MainActor.run {
        let defaults = try GroveShieldState.defaults()
        GroveShieldState.expire(defaults)
        let authorized = AuthorizationCenter.shared.authorizationStatus == .approved
        if !authorized { GroveShieldState.clear(defaults) }
        let ready = GroveShieldState.protectionReady(defaults)
        return ["authorized": authorized, "selectedCount": GroveShieldState.count(GroveShieldState.selection(defaults)),
                "protectionReady": ready, "supportsSchedules": true, "supportsAllowlist": true,
                "scheduledActive": ready && GroveShieldState.scheduled(defaults),
                "activeSessionId": ready ? (defaults.string(forKey: "sessionId") as Any? ?? NSNull()) : NSNull(),
                "storedSessionId": defaults.string(forKey: "sessionId") as Any? ?? NSNull(),
                "endsAt": ready ? (defaults.object(forKey: "endsAt") ?? NSNull()) : NSNull()]
      }
    }
    AsyncFunction("authorize") { () async throws in
      try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
    }
    AsyncFunction("selectApps") { (promise: Promise) in
      Task { @MainActor in self.presentPicker(promise) }
    }
    AsyncFunction("updateWidget") { (raw: String) async throws in try await GroveWidgetBridge.update(raw) }
    AsyncFunction("authorizeUsage") { () async throws in
      try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
    }
    AsyncFunction("presentUsageReport") { (days: Int) async throws in
      try await MainActor.run {
        guard (1...7).contains(days) else { throw self.failure("Choose one to seven days.") }
        guard AuthorizationCenter.shared.authorizationStatus == .approved else { throw self.failure("Authorize Screen Time in Grove Settings first.") }
        guard let presenter = self.appContext?.utilities?.currentViewController() else { throw self.failure("No screen is available for the report.") }
        let report = GroveUsageReportHost(days: days) { presenter.dismiss(animated: true) }
        let host = UIHostingController(rootView: report); host.isModalInPresentation = true
        presenter.present(host, animated: true)
      }
    }
    AsyncFunction("listApps") { () -> [[String: String]] in [] }
    AsyncFunction("setSelectedApps") { (_: [String]) throws -> Int in
      throw NSError(domain: "GroveFocus", code: 2, userInfo: [NSLocalizedDescriptionKey: "Use Apple’s private app picker."])
    }
    AsyncFunction("startSession") { (id: String, endsAt: Double) async throws in
      try await MainActor.run {
        let defaults = try GroveShieldState.defaults()
        GroveShieldState.expire(defaults)
        guard GroveShieldState.protectionReady(defaults) else { throw self.failure("Authorize protection and choose a valid app selection first.") }
        let now = Date(), end = Date(timeIntervalSince1970: ceil(endsAt / 1000))
        // Apple's DeviceActivity intervals must span at least fifteen minutes.
        guard endsAt.isFinite, !id.isEmpty, end.timeIntervalSince(now) >= 895, end.timeIntervalSince(now) <= 10800 else { throw self.failure("Protected iPhone sessions require 15 to 180 minutes.") }
        if let previous = defaults.string(forKey: "sessionId"), previous != id { throw self.failure("Another protected session is active.") }
        let calendar = Calendar.current
        let startParts = calendar.dateComponents([.year, .month, .day, .hour, .minute, .second], from: now.addingTimeInterval(-5))
        let endParts = calendar.dateComponents([.year, .month, .day, .hour, .minute, .second], from: end)
        defaults.set(id, forKey: "sessionId"); defaults.set(endsAt, forKey: "endsAt")
        do {
          try DeviceActivityCenter().startMonitoring(self.activity, during: DeviceActivitySchedule(intervalStart: startParts, intervalEnd: endParts, repeats: false))
          GroveShieldState.refresh(defaults)
        } catch {
          GroveShieldState.clear(defaults); DeviceActivityCenter().stopMonitoring([self.activity]); throw error
        }
      }
    }
    AsyncFunction("endSession") { (id: String?) async throws in
      try await MainActor.run {
        let defaults = try GroveShieldState.defaults()
        if id == nil || defaults.string(forKey: "sessionId") == id {
          GroveShieldState.clear(defaults); DeviceActivityCenter().stopMonitoring([self.activity])
        }
      }
    }
    AsyncFunction("setBlockingMode") { (mode: String) async throws in
      try await MainActor.run {
        let defaults = try GroveShieldState.defaults(); GroveShieldState.expire(defaults)
        guard defaults.string(forKey: "sessionId") == nil, ["blocklist", "allowlist"].contains(mode) else { throw self.failure("Finish the session before changing protection mode.") }
        let chosen = GroveShieldState.selection(defaults)
        if mode == "allowlist" && (!chosen.categoryTokens.isEmpty || chosen.applicationTokens.count > 49 || chosen.webDomainTokens.count > 49) { throw self.failure("For an allowlist, select individual apps or websites, up to 49 of each, without categories.") }
        defaults.set(mode, forKey: "mode"); GroveShieldState.refresh(defaults)
      }
    }
    AsyncFunction("setSchedules") { (raw: String) async throws in
      try await MainActor.run {
        let defaults = try GroveShieldState.defaults(); GroveShieldState.expire(defaults)
        guard defaults.string(forKey: "sessionId") == nil, let data = raw.data(using: .utf8) else { throw self.failure("Finish the session first.") }
        let windows = try JSONDecoder().decode([GroveGuardWindow].self, from: data)
        guard windows.count <= 2, Set(windows.map(\.id)).count == windows.count, windows.allSatisfy({ w in
          w.id.range(of: "^[a-zA-Z0-9-]{1,60}$", options: .regularExpression) != nil && !w.name.isEmpty && w.name.count <= 24 && !w.days.isEmpty && w.days.count <= 7 && Set(w.days).count == w.days.count && w.days.allSatisfy { (0...6).contains($0) } && (0...1439).contains(w.start) && (0...1439).contains(w.end) && (w.end - w.start + 1440) % 1440 >= 15
        }) else { throw self.failure("Use valid weekly windows of at least 15 minutes.") }
        if windows.contains(where: \.enabled) && !GroveShieldState.protectionReady(defaults) { throw self.failure("Authorize protection and choose a valid app selection first.") }
        let previous = GroveShieldState.windows(defaults), center = DeviceActivityCenter()
        center.stopMonitoring(center.activities.filter { $0.rawValue.hasPrefix("grove.guard.") })
        do { try self.installSchedules(windows); defaults.set(try JSONEncoder().encode(windows), forKey: "windows"); GroveShieldState.refresh(defaults) }
        catch { center.stopMonitoring(center.activities.filter { $0.rawValue.hasPrefix("grove.guard.") }); try? self.installSchedules(previous); throw error }
      }
    }
  }
  @MainActor private func installSchedules(_ windows: [GroveGuardWindow]) throws {
    for window in windows where window.enabled {
      for day in window.days {
        var start = DateComponents(); start.weekday = day + 1; start.hour = window.start / 60; start.minute = window.start % 60
        var end = DateComponents(); end.weekday = window.end <= window.start ? (day + 1) % 7 + 1 : day + 1; end.hour = window.end / 60; end.minute = window.end % 60
        try DeviceActivityCenter().startMonitoring(DeviceActivityName("grove.guard.\(window.id).\(day)"), during: DeviceActivitySchedule(intervalStart: start, intervalEnd: end, repeats: true))
      }
    }
  }
  private func failure(_ message: String) -> NSError { NSError(domain: "GroveFocus", code: 3, userInfo: [NSLocalizedDescriptionKey: message]) }
  @MainActor private func presentPicker(_ promise: Promise) {
    do {
      let defaults = try GroveShieldState.defaults()
      GroveShieldState.expire(defaults)
      guard !pickerOpen, defaults.string(forKey: "sessionId") == nil else { throw failure("Finish the current session before choosing apps.") }
      guard AuthorizationCenter.shared.authorizationStatus == .approved else { throw failure("Authorize Screen Time first.") }
      guard let presenter = appContext?.utilities?.currentViewController() else { throw failure("No screen is available for the app picker.") }
      pickerOpen = true
      let picker = GroveAppPicker(initial: GroveShieldState.selection(defaults)) { selection in
        defer { self.pickerOpen = false; presenter.dismiss(animated: true) }
        guard let selection else { promise.resolve(GroveShieldState.count(GroveShieldState.selection(defaults))); return }
        do {
          if defaults.string(forKey: "mode") == "allowlist" && (!selection.categoryTokens.isEmpty || selection.applicationTokens.count > 49 || selection.webDomainTokens.count > 49) { throw self.failure("Choose individual allowed apps or websites, up to 49 of each, without categories.") }
          if GroveShieldState.count(selection) == 0 && (defaults.string(forKey: "mode") == "allowlist" || GroveShieldState.windows(defaults).contains(where: \.enabled)) { throw self.failure("Disable Time Guard or choose a protected app or website before clearing the selection.") }
          defaults.set(try JSONEncoder().encode(selection), forKey: "selection")
          GroveShieldState.refresh(defaults)
          promise.resolve(GroveShieldState.count(selection))
        } catch { promise.reject(error) }
      }
      let host = UIHostingController(rootView: picker)
      host.isModalInPresentation = true
      presenter.present(host, animated: true)
    } catch { promise.reject(error) }
  }
}

private struct GroveAppPicker: View {
  @State private var selection: FamilyActivitySelection
  let finish: (FamilyActivitySelection?) -> Void
  init(initial: FamilyActivitySelection, finish: @escaping (FamilyActivitySelection?) -> Void) {
    _selection = State(initialValue: initial); self.finish = finish
  }
  var body: some View {
    NavigationView {
      FamilyActivityPicker(selection: $selection).navigationTitle("Make room to focus")
        .toolbar {
          ToolbarItem(placement: .cancellationAction) { Button("Cancel") { finish(nil) } }
          ToolbarItem(placement: .confirmationAction) { Button("Save") { finish(selection) } }
        }
    }
  }
}

private struct GroveUsageReportHost: View {
  let days: Int
  let close: () -> Void
  private var interval: DateInterval {
    let calendar = Calendar.current
    let start = calendar.date(byAdding: .day, value: 1 - days, to: calendar.startOfDay(for: Date()))!
    return DateInterval(start: start, end: Date())
  }
  var body: some View {
    NavigationView {
      DeviceActivityReport(DeviceActivityReport.Context("Grove usage"), filter: DeviceActivityFilter(segment: .daily(during: interval), users: .all, devices: .init([.iPhone, .iPad])))
        .navigationTitle(days == 1 ? "Today's screen time" : "Seven days")
        .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done", action: close) } }
    }
  }
}
