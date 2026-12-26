import Foundation
import DeviceActivity
import ManagedSettings
import SwiftUI

extension DeviceActivityReport.Context { static let groveUsage = Self("Grove usage") }
struct GroveUsageItem: Identifiable {
  let id: String
  let name: String
  var seconds: TimeInterval
}
struct GroveUsageConfiguration { let minutes: Int; let apps: [GroveUsageItem] }
@main
struct GroveReportExtension: DeviceActivityReportExtension {
  var body: some DeviceActivityReportScene { GroveUsageScene { GroveUsageView(report: $0) } }
}
struct GroveUsageScene: DeviceActivityReportScene {
  let context: DeviceActivityReport.Context = .groveUsage
  let content: (GroveUsageConfiguration) -> GroveUsageView
  func makeConfiguration(representing data: DeviceActivityResults<DeviceActivityData>) async -> GroveUsageConfiguration {
    var seconds: TimeInterval = 0
    var apps: [String: GroveUsageItem] = [:]
    for await device in data {
      for await segment in device.activitySegments {
        seconds += segment.totalActivityDuration
        for await category in segment.categories {
          for await app in category.applications {
            let token = app.application.token.flatMap { try? JSONEncoder().encode($0).base64EncodedString() }
            let id = app.application.bundleIdentifier ?? token ?? "other"
            let name = app.application.localizedDisplayName ?? "Other private apps"
            if var existing = apps[id] { existing.seconds += app.totalActivityDuration; apps[id] = existing }
            else { apps[id] = GroveUsageItem(id: id, name: name, seconds: app.totalActivityDuration) }
          }
        }
      }
    }
    return GroveUsageConfiguration(minutes: Int(seconds / 60), apps: apps.values.sorted { $0.seconds > $1.seconds })
  }
}
struct GroveUsageView: View {
  let report: GroveUsageConfiguration
  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 20) {
        Label("Your time, in perspective", systemImage: "leaf.circle").font(.title2).foregroundColor(.green)
        Text("\(report.minutes) min").font(.system(size: 44, weight: .medium, design: .rounded))
        Text("Screen activity reported by Apple for the selected range.")
        ForEach(Array(report.apps.prefix(20))) { app in HStack { Text(app.name); Spacer(); Text("\(Int(app.seconds / 60)) min").monospacedDigit() } }
        if report.apps.isEmpty { Text("Apple has no activity to report for this range.").foregroundColor(.secondary) }
        Text("Names may be hidden by Apple's privacy controls. This report stays inside the private report extension. Grove does not export or sync it.").font(.footnote).foregroundColor(.secondary)
      }.padding(24)
    }
  }
}
