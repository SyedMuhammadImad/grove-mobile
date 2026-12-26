package expo.modules.grovefocus

// Pure wall-clock model shared by the widget renderer and JVM boundary tests.
internal object WidgetTimer {
  data class Snapshot(val start: Long, val end: Long, val duration: Long, val target: Long,
    val mode: String, val pausedAt: Long, val pausedMs: Long)
  data class Display(val label: String, val countdown: Boolean = false, val anchor: Long = 0,
    val frozen: String? = null, val refreshAt: Long = 0)
  private const val MAX_PAUSE = 300_000L
  fun display(s: Snapshot, now: Long): Display {
    if (s.start <= 0 || s.end <= s.start || s.duration !in 300_000L..10_800_000L || s.target !in 300_000L..s.duration ||
      s.pausedMs < 0 || (s.pausedAt != 0L && s.pausedAt < s.start)) return Display("Open Grove to refresh")
    val extraPause = if (s.pausedAt > 0) (now - s.pausedAt).coerceIn(0, MAX_PAUSE) else 0L
    val end = s.end + extraPause
    if (now >= end) return Display("Ready · open Grove to save")
    val paused = s.pausedAt > 0 && now < s.pausedAt + MAX_PAUSE
    val elapsed = ((if (paused) s.pausedAt else now) - s.start - s.pausedMs - (if (paused) 0 else extraPause)).coerceIn(0, s.duration)
    val up = s.mode == "stopwatch" || elapsed >= s.target
    val overtime = s.mode != "stopwatch" && elapsed >= s.target
    val value = if (up) elapsed - (if (overtime) s.target else 0) else s.target - elapsed
    val label = if (paused) "Paused · resumes after five minutes" else if (overtime) "Extra focus" else if (up) "Stopwatch" else "Growing"
    val next = if (paused) minOf(end, s.pausedAt + MAX_PAUSE) else if (!up) minOf(end, now + s.target - elapsed) else end
    return Display(label, !up, if (up) now - value else now + value,
      if (paused) clock(value) else null, next)
  }
  private fun clock(ms: Long): String {
    val seconds = ms / 1000
    return if (seconds >= 3600) "%d:%02d:%02d".format(seconds / 3600, seconds / 60 % 60, seconds % 60)
      else "%02d:%02d".format(seconds / 60, seconds % 60)
  }
}
