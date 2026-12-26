package expo.modules.grovefocus

import android.content.Context
import android.content.Intent
import org.json.JSONArray
import java.util.Calendar

internal object FocusStore {
  fun schedules(context: Context): JSONArray = try { JSONArray(prefs(context).getString("windows", "[]")) } catch (_: Exception) { JSONArray() }
  fun scheduleEnd(context: Context, now: Long = System.currentTimeMillis()): Long {
    var end = 0L
    val windows = schedules(context)
    for (i in 0 until windows.length()) {
      val w = windows.optJSONObject(i) ?: continue
      if (!w.optBoolean("enabled")) continue
      val days = w.optJSONArray("days") ?: continue
      for (offset in -1..0) {
        val start = Calendar.getInstance().apply { timeInMillis = now; add(Calendar.DATE, offset); set(Calendar.HOUR_OF_DAY, w.optInt("start") / 60); set(Calendar.MINUTE, w.optInt("start") % 60); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
        if (!(0 until days.length()).any { days.optInt(it) == start.get(Calendar.DAY_OF_WEEK) - 1 }) continue
        val finish = (start.clone() as Calendar).apply { set(Calendar.HOUR_OF_DAY, w.optInt("end") / 60); set(Calendar.MINUTE, w.optInt("end") % 60); if (w.optInt("end") <= w.optInt("start")) add(Calendar.DATE, 1) }
        if (now >= start.timeInMillis && now < finish.timeInMillis) end = maxOf(end, finish.timeInMillis)
      }
    }
    return end
  }
  fun protectionEnd(context: Context) = maxOf(prefs(context).getLong("endsAt", 0), scheduleEnd(context))
  fun shouldShield(context: Context, app: String): Boolean {
    if (app in excluded(context)) return false
    val chosen = selected(context)
    if (prefs(context).getString("mode", "blocklist") != "allowlist") return app in chosen
    // An empty app allowlist (including a website-only setup) must never shield every app.
    val launchable = context.packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0).map { it.activityInfo.packageName }.toSet() - excluded(context)
    return GuardSafety.shieldAllowlist(app, chosen, launchable)
  }
  fun prefs(context: Context) = context.getSharedPreferences("grove_focus_shield", Context.MODE_PRIVATE)
  fun sites(context: Context): Set<String> = try {
    val raw = JSONArray(prefs(context).getString("sites", "[]"))
    SiteRules.rules((0 until raw.length()).map { raw.getString(it) })
  } catch (_: Exception) { emptySet() }
  fun selected(context: Context): Set<String> {
    val raw = prefs(context).getString("selected", "[]") ?: "[]"
    return try { val a = JSONArray(raw); (0 until a.length()).map { a.getString(it) }.toSet() } catch (_: Exception) { emptySet() }
  }
  fun eligibleSelected(context: Context): Set<String> {
    val launchable = context.packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0).map { it.activityInfo.packageName }.toSet() - excluded(context)
    return selected(context).intersect(launchable)
  }
  fun expire(context: Context) {
    val p = prefs(context)
    if (p.getLong("endsAt", 0) <= System.currentTimeMillis()) p.edit().remove("sessionId").remove("endsAt").apply()
  }
  fun excluded(context: Context): Set<String> {
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val launchers = context.packageManager.queryIntentActivities(home, 0).map { it.activityInfo.packageName } + context.packageManager.queryIntentActivities(Intent(Intent.ACTION_DIAL), 0).map { it.activityInfo.packageName }
    // Never shield the launcher, Settings, system UI, phone/dialer, permission controller or Grove itself.
    return (launchers + listOf(context.packageName, "android", "com.android.settings", "com.android.systemui", "com.android.phone", "com.android.dialer", "com.google.android.dialer", "com.android.permissioncontroller", "com.google.android.permissioncontroller")).toSet()
  }
}
