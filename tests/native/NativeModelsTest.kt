package expo.modules.grovefocus

fun main() {
  var assertions = 0
  fun expect(value: Boolean) { check(value) { "Native model assertion ${assertions + 1} failed" }; assertions++ }
  for ((raw, expected) in listOf("YouTube.COM" to "youtube.com", "https://m.youtube.com/watch?v=1" to "m.youtube.com",
    "https://example.com.:443/a" to "example.com", "bücher.de" to "xn--bcher-kva.de")) expect(SiteRules.host(raw) == expected)
  for (raw in listOf("", "hello world", "javascript:alert(1)", "https://user:password@example.com", "https://example.com@evil.com",
    "https://example.com%2eevil.com", "https://example.com\\@evil.com", "https://example.com:70000", "localhost", "127.0.0.1", "https://[::1]", "bad..com", "-bad.com", "https://ex\nample.com", "x".repeat(2049))) expect(SiteRules.host(raw) == null)
  val rules = SiteRules.rules(listOf("youtube.com", "YOUTUBE.com", "example.org"))
  expect(rules.size == 2)
  for (host in listOf("youtube.com", "m.youtube.com", "a.b.youtube.com")) expect(SiteRules.blocked(host, rules))
  for (host in listOf("notyoutube.com", "youtube.com.evil.org", "example.com")) expect(!SiteRules.blocked(host, rules))
  expect(runCatching { SiteRules.rules(List(51) { "example.com" }) }.isFailure)
  expect(runCatching { SiteRules.rules(listOf("example.com", "bad domain")) }.isFailure)
  // Deterministic domain-boundary stress: suffix checks must never match lookalikes.
  repeat(2000) { i ->
    expect(SiteRules.blocked("sub$i.youtube.com", rules))
    expect(!SiteRules.blocked("sub${i}youtube.com", rules))
    expect(!SiteRules.blocked("youtube.com.sub$i.net", rules))
  }
  val start = 1_000_000L
  val normal = WidgetTimer.Snapshot(start, start + 1_500_000, 1_500_000, 1_500_000, "countdown", 0, 0)
  var d = WidgetTimer.display(normal, start + 60_000)
  expect(d.countdown && d.anchor == start + 1_500_000 && d.refreshAt == start + 1_500_000)
  expect(WidgetTimer.display(normal, normal.end).anchor == 0L)
  val stopwatch = normal.copy(end = start + 10_800_000, duration = 10_800_000, target = 10_800_000, mode = "stopwatch")
  d = WidgetTimer.display(stopwatch, start + 60_000)
  expect(!d.countdown && d.anchor == start && d.label == "Stopwatch")
  val extended = stopwatch.copy(mode = "countdown", target = 300_000)
  d = WidgetTimer.display(extended, start + 299_999)
  expect(d.countdown && d.anchor == start + 300_000 && d.refreshAt == start + 300_000)
  d = WidgetTimer.display(extended, start + 300_000)
  expect(!d.countdown && d.anchor == start + 300_000 && d.label == "Extra focus")
  val paused = normal.copy(pausedAt = start + 60_000)
  d = WidgetTimer.display(paused, start + 120_000)
  expect(d.frozen == "24:00" && d.refreshAt == start + 360_000)
  d = WidgetTimer.display(paused, start + 360_000)
  expect(d.frozen == null && d.anchor == normal.end + 300_000 && d.countdown)
  expect(WidgetTimer.display(paused, normal.end + 300_000).anchor == 0L)
  val resumed = normal.copy(end = normal.end + 60_000, pausedMs = 60_000)
  expect(WidgetTimer.display(resumed, start + 120_000).anchor == resumed.end)
  expect(WidgetTimer.display(stopwatch.copy(pausedAt = start + 60_000), start + 120_000).frozen == "01:00")
  expect(WidgetTimer.display(extended.copy(pausedAt = start + 360_000), start + 400_000).frozen == "01:00")
  expect(WidgetTimer.display(normal.copy(duration = -1), start).anchor == 0L)
  expect(WidgetTimer.display(normal.copy(pausedAt = start - 1), start).anchor == 0L)
  println("PASS $assertions native domain/widget assertions")
}
