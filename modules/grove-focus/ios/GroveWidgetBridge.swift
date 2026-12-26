import Foundation
import WidgetKit
import ActivityKit

enum GroveWidgetBridge {
  @MainActor static func update(_ raw: String) async throws {
    guard let data = raw.data(using: .utf8), data.count < 4096 else { return }
    let snapshot = try JSONDecoder().decode(GroveWidgetSnapshot.self, from: data)
    let defaults = try GroveShieldState.defaults()
    defaults.set(data, forKey: "widgetSnapshot")
    WidgetCenter.shared.reloadTimelines(ofKind: "GroveGarden")
    let active = Activity<GroveActivityAttributes>.activities
    guard let id = snapshot.sessionId, let end = snapshot.endsAt, end > Date().timeIntervalSince1970 * 1000 else {
      for activity in active { await activity.end(nil, dismissalPolicy: .immediate) }
      defaults.removeObject(forKey: "liveSession"); return
    }
    let target = Date(timeIntervalSince1970: (snapshot.targetAt ?? end) / 1000)
    let state = GroveActivityAttributes.ContentState(tree: snapshot.tree, endsAt: target, paused: snapshot.paused)
    let content = ActivityContent(state: state, staleDate: Date(timeIntervalSince1970: end / 1000))
    if let existing = active.first(where: { $0.attributes.sessionId == id }) {
      await existing.update(content); return
    }
    for old in active { await old.end(nil, dismissalPolicy: .immediate) }
    // Do not recreate an activity the person dismissed during this same session.
    guard defaults.string(forKey: "liveSession") != id, ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    defaults.set(id, forKey: "liveSession")
    do {
      _ = try Activity.request(attributes: GroveActivityAttributes(sessionId: id), content: content, pushType: nil)
      defaults.removeObject(forKey: "liveError")
    } catch { defaults.set("Live Activity could not start. Check iPhone settings.", forKey: "liveError") }
  }
}
