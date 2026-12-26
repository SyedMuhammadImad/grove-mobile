package expo.modules.grovefocus

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Process
import java.util.Calendar

object UsageReport {
  fun authorized(c: Context): Boolean {
    val ops = c.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    return ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.packageName) == AppOpsManager.MODE_ALLOWED
  }
  fun read(c: Context, days: Int): Map<String, Any> {
    require(days in 1..7) { "Choose one to seven days" }
    val end = System.currentTimeMillis()
    val calendar = Calendar.getInstance().apply { timeInMillis = end; set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0); add(Calendar.DAY_OF_YEAR, 1 - days) }
    val start = calendar.timeInMillis
    if (!authorized(c)) return mapOf("authorized" to false, "start" to start.toDouble(), "end" to end.toDouble(), "apps" to emptyList<Any>())
    val manager = c.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    // A bounded lookback can identify an app already foreground at midnight. Android may retain fewer events.
    val events = manager.queryEvents(start - 86_400_000L, end) ?: return mapOf("authorized" to true, "start" to start.toDouble(), "end" to end.toDouble(), "apps" to emptyList<Any>())
    val event = UsageEvents.Event()
    var foreground: String? = null; var since = start
    val totals = mutableMapOf<String, Long>()
    fun close(at: Long) {
      val id = foreground ?: return
      val duration = (at.coerceIn(start, end) - since.coerceAtLeast(start)).coerceAtLeast(0)
      totals[id] = (totals[id] ?: 0L) + duration
      foreground = null
    }
    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      when (event.eventType) {
        1 -> { if (foreground != event.packageName) { close(event.timeStamp); foreground = event.packageName; since = event.timeStamp } }
        2 -> if (foreground == event.packageName) close(event.timeStamp)
        16, 17, 26 -> close(event.timeStamp) // screen off, lock, shutdown
      }
    }
    close(end)
    val pm = c.packageManager
    val apps = totals.filterValues { it > 0 }.entries.sortedByDescending { it.value }.take(100).map { (id, ms) ->
      val label = try { pm.getApplicationLabel(pm.getApplicationInfo(id, 0)).toString() } catch (_: Exception) { id }
      mapOf("id" to id, "name" to label, "milliseconds" to ms.toDouble())
    }
    return mapOf("authorized" to true, "start" to start.toDouble(), "end" to end.toDouble(), "apps" to apps)
  }
}
