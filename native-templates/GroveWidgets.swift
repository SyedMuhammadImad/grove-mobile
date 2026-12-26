import Foundation
import WidgetKit
import SwiftUI
import ActivityKit

struct GroveEntry: TimelineEntry {
  let date: Date
  let snapshot: GroveWidgetSnapshot?
}
struct GroveProvider: TimelineProvider {
  func placeholder(in context: Context) -> GroveEntry { GroveEntry(date: Date(), snapshot: nil) }
  func getSnapshot(in context: Context, completion: @escaping (GroveEntry) -> Void) { completion(entry()) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<GroveEntry>) -> Void) {
    let current = entry(), midnight = Calendar.current.startOfDay(for: Calendar.current.date(byAdding: .day, value: 1, to: Date())!)
    var entries = [current]
    if let end = current.snapshot?.endsAt, end > Date().timeIntervalSince1970 * 1000 { entries.append(GroveEntry(date: Date(timeIntervalSince1970: end / 1000), snapshot: current.snapshot)) }
    completion(Timeline(entries: entries, policy: .after(midnight)))
  }
  private func entry() -> GroveEntry {
    let group = Bundle.main.object(forInfoDictionaryKey: "GroveAppGroup") as? String ?? ""
    let data = UserDefaults(suiteName: group)?.data(forKey: "widgetSnapshot")
    return GroveEntry(date: Date(), snapshot: data.flatMap { try? JSONDecoder().decode(GroveWidgetSnapshot.self, from: $0) })
  }
}
struct GroveWidgetView: View {
  let entry: GroveEntry
  private var today: Int {
    let formatter = DateFormatter(); formatter.dateFormat = "yyyy-MM-dd"; formatter.locale = Locale(identifier: "en_US_POSIX")
    return entry.snapshot?.day == formatter.string(from: entry.date) ? entry.snapshot?.today ?? 0 : 0
  }
  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      Label("grove.", systemImage: "leaf.fill").font(.headline)
      if let s = entry.snapshot, let end = s.endsAt, end > entry.date.timeIntervalSince1970 * 1000 {
        Text(s.tree).font(.caption)
        if s.paused { Text("Paused").font(.title2) }
        else { Text(timerInterval: entry.date...Date(timeIntervalSince1970: end / 1000), countsDown: true).font(.title2).monospacedDigit() }
        Text("Open your focus timer").font(.caption2)
      } else {
        Text("\(today) min today").font(.title3)
        Text("\(entry.snapshot?.grown ?? 0) trees grown").font(.caption)
        Text("Make a little time.").font(.caption2)
      }
    }.padding(14).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).background(Color(red: 0.91, green: 0.94, blue: 0.87)).foregroundColor(Color(red: 0.13, green: 0.24, blue: 0.2)).widgetURL(URL(string: "grovefocus://focus"))
  }
}
struct GroveGardenWidget: Widget {
  let kind = "GroveGarden"
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: GroveProvider()) { entry in
      if #available(iOS 17.0, *) { GroveWidgetView(entry: entry).containerBackground(for: .widget) { Color(red: 0.91, green: 0.94, blue: 0.87) } }
      else { GroveWidgetView(entry: entry) }
    }
      .configurationDisplayName("A little Grove").description("Today's focus and your current session.").supportedFamilies([.systemSmall, .systemMedium])
  }
}
struct GroveLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: GroveActivityAttributes.self) { context in
      HStack {
        Image(systemName: "leaf.fill").foregroundColor(.green)
        VStack(alignment: .leading) { Text("Growing in Grove").font(.headline); Text(context.state.tree).font(.caption) }
        Spacer()
        if context.isStale { Text("Open Grove").font(.caption) }
        else if context.state.paused { Text("Paused") }
        else { Text(timerInterval: Date.distantPast...context.state.endsAt, countsDown: true).monospacedDigit().frame(maxWidth: 110) }
      }.padding().widgetURL(URL(string: "grovefocus://focus"))
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) { Label("Grove", systemImage: "leaf.fill") }
        DynamicIslandExpandedRegion(.trailing) { Text(context.state.paused ? "Paused" : "Focusing") }
        DynamicIslandExpandedRegion(.bottom) { Text(context.state.tree) }
      } compactLeading: { Image(systemName: "leaf.fill") }
        compactTrailing: { Text(context.state.paused ? "Ⅱ" : "Focus").font(.caption2) }
        minimal: { Image(systemName: "leaf.fill") }
        .widgetURL(URL(string: "grovefocus://focus"))
    }
  }
}
@main
struct GroveWidgetBundle: WidgetBundle {
  var body: some Widget { GroveGardenWidget(); GroveLiveActivity() }
}
