package expo.modules.grovefocus

import android.app.PendingIntent
import android.app.AlarmManager
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class GroveWidget : AppWidgetProvider() {
  override fun onUpdate(c: Context, manager: AppWidgetManager, ids: IntArray) { render(c, manager, ids) }
  override fun onReceive(c: Context, intent: Intent) {
    super.onReceive(c, intent)
    if (intent.action == "expo.modules.grovefocus.REFRESH_WIDGET") {
      val manager = AppWidgetManager.getInstance(c)
      render(c, manager, manager.getAppWidgetIds(ComponentName(c, GroveWidget::class.java)))
    }
  }
  companion object {
    fun update(c: Context, raw: String) {
      require(raw.length < 4096) { "Widget data exceeds limit" }
      JSONObject(raw)
      require(FocusStore.prefs(c).edit().putString("widgetSnapshot", raw).commit()) { "Could not save widget snapshot" }
      val manager = AppWidgetManager.getInstance(c)
      render(c, manager, manager.getAppWidgetIds(ComponentName(c, GroveWidget::class.java)))
    }
    private fun render(c: Context, manager: AppWidgetManager, ids: IntArray) {
      val data = try { JSONObject(FocusStore.prefs(c).getString("widgetSnapshot", "{}") ?: "{}") } catch (_: Exception) { JSONObject() }
      val now = System.currentTimeMillis()
      val timer = if (data.isNull("sessionId")) null else WidgetTimer.display(WidgetTimer.Snapshot(
        data.optLong("startedAt"), data.optLong("baseEndAt"), data.optLong("durationMs"), data.optLong("targetMs"),
        data.optString("mode"), data.optLong("pausedAt"), data.optLong("pausedMs")), now)
      val today = if (data.optString("day") == SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())) data.optInt("today", 0) else 0
      for (id in ids) {
        val views = RemoteViews(c.packageName, R.layout.grove_widget)
        views.setTextViewText(R.id.grove_widget_title, "grove.  ·  ${data.optInt("grown", 0)} trees")
        views.setTextViewText(R.id.grove_widget_summary, if (timer != null) "${data.optString("tree", "Growing")} · ${timer.label}" else "$today min today · a little more present")
        val running = timer != null && timer.anchor > 0 && timer.frozen == null
        views.setViewVisibility(R.id.grove_widget_timer, if (running) View.VISIBLE else View.GONE)
        views.setViewVisibility(R.id.grove_widget_frozen, if (timer?.frozen != null) View.VISIBLE else View.GONE)
        views.setTextViewText(R.id.grove_widget_frozen, timer?.frozen ?: "")
        views.setChronometerCountDown(R.id.grove_widget_timer, timer?.countdown ?: false)
        views.setChronometer(R.id.grove_widget_timer, SystemClock.elapsedRealtime() + (timer?.anchor ?: now) - now, null, running)
        val intent = c.packageManager.getLaunchIntentForPackage(c.packageName)
        if (intent != null) views.setOnClickPendingIntent(R.id.grove_widget_root, PendingIntent.getActivity(c, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        manager.updateAppWidget(id, views)
      }
      val alarm = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val pending = PendingIntent.getBroadcast(c, 410, Intent(c, GroveWidget::class.java).setAction("expo.modules.grovefocus.REFRESH_WIDGET"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      alarm.cancel(pending)
      if (ids.isNotEmpty()) {
        val midnight = java.util.Calendar.getInstance().apply { timeInMillis = now; add(java.util.Calendar.DATE, 1); set(java.util.Calendar.HOUR_OF_DAY, 0); set(java.util.Calendar.MINUTE, 0); set(java.util.Calendar.SECOND, 0); set(java.util.Calendar.MILLISECOND, 0) }.timeInMillis
        val next = timer?.refreshAt?.takeIf { it > now }?.let { minOf(it, midnight) } ?: midnight
        // Inexact by design: no exact-alarm permission. Doze may delay the label refresh.
        alarm.setAndAllowWhileIdle(AlarmManager.RTC, next, pending)
      }
    }
  }
}
