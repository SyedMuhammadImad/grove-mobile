package expo.modules.grovefocus

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Intent
import android.content.SharedPreferences
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

// Separate opt-in service: the original app shield still cannot retrieve content.
// Never traverse page text. Only read Chrome's explicit visible address-bar node.
class GroveWebsiteService : AccessibilityService(), SharedPreferences.OnSharedPreferenceChangeListener {
  private val handler = Handler(Looper.getMainLooper())
  private var foreground = ""
  private var overlay: View? = null
  private var lastScan = 0L
  private val refresh = Runnable { inspect() }
  override fun onServiceConnected() { FocusStore.prefs(this).registerOnSharedPreferenceChangeListener(this); foreground = rootInActiveWindow?.packageName?.toString() ?: ""; inspect() }
  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    val name = event?.packageName?.toString() ?: return
    if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && name != foreground) return
    if (name == packageName && overlay != null && event.className?.toString()?.endsWith(".MainActivity") != true) return
    foreground = name
    if (name != "com.android.chrome") { hide(); return }
    // Throttle rather than debounce: a continuously updating page cannot starve checks.
    if (android.os.SystemClock.elapsedRealtime() - lastScan >= 150) inspect()
  }
  override fun onSharedPreferenceChanged(p: SharedPreferences?, key: String?) { handler.post { inspect() } }
  private fun inspect() {
    try { inspectWindow() } catch (_: Exception) {
      // Revoked access or stale accessibility nodes must not trap the user.
      hide(); handler.removeCallbacks(refresh); handler.postDelayed(refresh, 1000)
    }
  }
  private fun inspectWindow() {
    lastScan = android.os.SystemClock.elapsedRealtime()
    handler.removeCallbacks(refresh)
    val active = FocusStore.protectionEnd(this) > System.currentTimeMillis()
    handler.postDelayed(refresh, if (active && foreground == "com.android.chrome") 1000 else 15_000)
    if (!active || foreground != "com.android.chrome") { hide(); return }
    val appShield = (getSystemService(ACCESSIBILITY_SERVICE) as AccessibilityManager)
      .getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK).any { it.resolveInfo.serviceInfo.packageName == packageName && it.resolveInfo.serviceInfo.name == GroveAccessibilityService::class.java.name }
    val mode = FocusStore.prefs(this).getString("mode", "blocklist") ?: "blocklist"
    if (!GuardSafety.canEnable(mode, appShield, FocusStore.eligibleSelected(this).size, true, FocusStore.sites(this).size)) { hide(); return }
    if (appShield && FocusStore.shouldShield(this, foreground)) { hide(); return }
    val root = rootInActiveWindow ?: run { hide(); return }
    if (root.packageName?.toString() == packageName && overlay != null) return
    if (root.packageName?.toString() != "com.android.chrome") { hide(); return }
    val nodes = root.findAccessibilityNodeInfosByViewId("com.android.chrome:id/url_bar")
    // No visited-domain cache, log or cloud upload. Ignore a focused address field
    // while the user is editing it, rather than blocking a partial search query.
    val blocked = nodes.take(4).any { node ->
      if (!node.isVisibleToUser || node.isFocused) false
      else node.text?.toString()?.takeIf { it.length <= 2048 }?.let { SiteRules.host(it) }?.let { SiteRules.blocked(it, FocusStore.sites(this)) } == true
    }
    if (blocked) show() else hide()
  }
  private fun show() {
    if (overlay != null) return
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(48, 48, 48, 48)
      setBackgroundColor(Color.rgb(250, 249, 243))
    }
    root.addView(TextView(this).apply { text = "Make room for your focus.\n\nThis website is on your focus list."; textSize = 24f; gravity = Gravity.CENTER; setTextColor(Color.rgb(32, 61, 50)) })
    root.addView(Button(this).apply { text = "Return to Grove"; setOnClickListener {
      hide(); packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)) }
    } })
    root.addView(TextView(this).apply { text = "End your session or edit Time Guard in Grove. Website protection can be disabled in Accessibility settings."; textSize = 14f; gravity = Gravity.CENTER; setPadding(0, 24, 0, 0) })
    try {
      (getSystemService(WINDOW_SERVICE) as WindowManager).addView(root, WindowManager.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.OPAQUE))
      overlay = root
    } catch (_: Exception) { overlay = null }
  }
  private fun hide() { overlay?.let { try { (getSystemService(WINDOW_SERVICE) as WindowManager).removeView(it) } catch (_: Exception) {} }; overlay = null }
  override fun onInterrupt() { hide() }
  override fun onDestroy() { handler.removeCallbacksAndMessages(null); FocusStore.prefs(this).unregisterOnSharedPreferenceChangeListener(this); hide(); super.onDestroy() }
}
