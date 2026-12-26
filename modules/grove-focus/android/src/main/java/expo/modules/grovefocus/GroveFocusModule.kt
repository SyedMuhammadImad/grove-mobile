package expo.modules.grovefocus

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray

class GroveFocusModule : Module() {
  private fun context(): Context = appContext.reactContext ?: throw IllegalStateException("Grove is not ready")
  private fun unavailablePicker(): Int { throw IllegalStateException("Use the Android app list") }
  private fun unavailableUsageReport(): Unit { throw IllegalStateException("Use the Android usage report") }
  private fun authorized(c: Context, service: String = GroveAccessibilityService::class.java.name): Boolean {
    val manager = c.getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager
    return manager.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK).any {
      it.resolveInfo.serviceInfo.packageName == c.packageName && it.resolveInfo.serviceInfo.name == service
    }
  }
  private fun websiteAuthorized(c: Context) = authorized(c, GroveWebsiteService::class.java.name)
  private fun chromeSupported(c: Context) = c.packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
    .any { it.activityInfo.packageName == "com.android.chrome" }
  private fun websiteReady(c: Context) = websiteAuthorized(c) && chromeSupported(c)
  private fun selections(c: Context) = (if (authorized(c)) FocusStore.eligibleSelected(c).size else 0) + (if (websiteReady(c)) FocusStore.sites(c).size else 0)
  private fun canEnable(c: Context) = GuardSafety.canEnable(FocusStore.prefs(c).getString("mode", "blocklist") ?: "blocklist", authorized(c), FocusStore.eligibleSelected(c).size, websiteReady(c), FocusStore.sites(c).size)
  override fun definition() = ModuleDefinition {
    Name("GroveFocus")
    AsyncFunction("getWebsiteProtection") {
      val c = context()
      mapOf("authorized" to websiteAuthorized(c), "sites" to FocusStore.sites(c).sorted())
    }
    AsyncFunction("authorizeWebsites") {
      val c = context()
      c.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    AsyncFunction("setBlockedSites") { values: List<String> ->
      val c = context(); FocusStore.expire(c)
      require(!FocusStore.prefs(c).contains("sessionId")) { "Finish the protected session first" }
      val sites = SiteRules.rules(values)
      require(FocusStore.prefs(c).edit().putString("sites", JSONArray(sites.toList()).toString()).commit()) { "Could not save website rules" }
    }
    AsyncFunction("updateWidget") { raw: String -> GroveWidget.update(context(), raw) }
    AsyncFunction("authorizeUsage") {
      val c = context()
      c.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    AsyncFunction("getUsageReport") { days: Int -> UsageReport.read(context(), days) }
    AsyncFunction("presentUsageReport") { _: Int -> unavailableUsageReport() }
    AsyncFunction("getStatus") {
      val c = context(); FocusStore.expire(c); val p = FocusStore.prefs(c)
      val ready = canEnable(c)
      mapOf("authorized" to (authorized(c) || websiteAuthorized(c)), "selectedCount" to selections(c),
        "protectionReady" to ready,
        "appAuthorized" to authorized(c), "appSelectionCount" to FocusStore.eligibleSelected(c).size,
        "websiteAuthorized" to websiteAuthorized(c), "websiteCount" to FocusStore.sites(c).size, "websiteSupported" to chromeSupported(c),
        "supportsSchedules" to true, "supportsAllowlist" to true, "scheduledActive" to (ready && FocusStore.scheduleEnd(c) > System.currentTimeMillis()),
        "activeSessionId" to if (ready) p.getString("sessionId", null) else null,
        "storedSessionId" to p.getString("sessionId", null),
        "endsAt" to if (ready && p.contains("endsAt")) p.getLong("endsAt", 0).toDouble() else null)
    }
    AsyncFunction("authorize") {
      val c = context()
      if (!authorized(c)) c.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    AsyncFunction("listApps") {
      val c = context(); val pm = c.packageManager; val excluded = FocusStore.excluded(c)
      pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        .map { mapOf("id" to it.activityInfo.packageName, "name" to it.loadLabel(pm).toString(), "selected" to (it.activityInfo.packageName in FocusStore.selected(c))) }
        .filter { it["id"]?.toString() !in excluded }.distinctBy { it["id"] }.sortedBy { it["name"].toString().lowercase() }
    }
    AsyncFunction("setSelectedApps") { ids: List<String> ->
      val c = context(); FocusStore.expire(c)
      require(!FocusStore.prefs(c).contains("sessionId")) { "Finish the current session first" }
      val allowed = c.packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0).map { it.activityInfo.packageName }.toSet() - FocusStore.excluded(c)
      val safe = ids.filter { it in allowed }.distinct()
      if (FocusStore.prefs(c).getString("mode", "blocklist") == "allowlist") require(safe.isNotEmpty()) { "Choose at least one allowed app before saving an allowlist" }
      require(FocusStore.prefs(c).edit().putString("selected", JSONArray(safe).toString()).commit()) { "Could not save selected apps" }
      safe.size
    }
    AsyncFunction("selectApps") { unavailablePicker() }
    AsyncFunction("setBlockingMode") { mode: String ->
      val c = context(); FocusStore.expire(c)
      require(!FocusStore.prefs(c).contains("sessionId")) { "Finish the protected session first" }
      require(mode == "blocklist" || mode == "allowlist") { "Invalid protection mode" }
      // Keep mode changes available after permission loss or app removal, so users can disable schedules.
      // setSchedules and startSession validate selections when protection is enabled.
      require(FocusStore.prefs(c).edit().putString("mode", mode).commit()) { "Could not save protection mode" }
    }
    AsyncFunction("setSchedules") { raw: String ->
      val c = context(); FocusStore.expire(c)
      require(!FocusStore.prefs(c).contains("sessionId")) { "Finish the protected session first" }
      val windows = JSONArray(raw)
      require(windows.length() <= 2) { "Maximum two weekly windows" }
      val ids = mutableSetOf<String>()
      for (i in 0 until windows.length()) {
        val w = windows.getJSONObject(i); val days = w.getJSONArray("days")
        require(w.get("start") is Int && w.get("end") is Int && w.get("enabled") is Boolean && (0 until days.length()).all { days.get(it) is Int }) { "Invalid schedule fields" }
        val start = w.getInt("start"); val end = w.getInt("end")
        require(w.getString("id").matches(Regex("[a-zA-Z0-9-]{1,60}")) && ids.add(w.getString("id"))) { "Invalid or duplicate schedule ID" }
        require(w.getString("name").length in 1..24 && days.length() in 1..7 && (0 until days.length()).all { days.getInt(it) in 0..6 } && (0 until days.length()).map { days.getInt(it) }.toSet().size == days.length()) { "Invalid weekdays" }
        require(start in 0..1439 && end in 0..1439 && (end - start + 1440) % 1440 >= 15) { "Use windows of at least 15 minutes" }
        if (w.getBoolean("enabled")) require(canEnable(c)) { "Authorize protection and choose installed apps or supported websites first" }
      }
      require(FocusStore.prefs(c).edit().putString("windows", windows.toString()).commit()) { "Could not save schedules" }
    }
    AsyncFunction("startSession") { id: String, endsAt: Double ->
      val c = context(); val remaining = endsAt.toLong() - System.currentTimeMillis()
      require(canEnable(c)) { "Authorize protection and choose installed apps or supported websites first" }
      require(id.isNotEmpty() && endsAt.isFinite() && remaining in 1L..10_800_000L) { "Invalid focus deadline" }
      FocusStore.expire(c); val p = FocusStore.prefs(c)
      require(!p.contains("sessionId") || p.getString("sessionId", null) == id) { "Another protected session is already active" }
      require(p.edit().putString("sessionId", id).putLong("endsAt", endsAt.toLong()).commit()) { "Could not save focus deadline" }
    }
    AsyncFunction("endSession") { id: String? ->
      val p = FocusStore.prefs(context())
      if (id == null || p.getString("sessionId", null) == id) {
        require(p.edit().remove("sessionId").remove("endsAt").commit()) { "Could not clear focus deadline" }
      }
    }
  }
}
