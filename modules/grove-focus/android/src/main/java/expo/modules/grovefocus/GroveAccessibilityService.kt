package expo.modules.grovefocus

import android.accessibilityservice.AccessibilityService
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
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class GroveAccessibilityService : AccessibilityService(), SharedPreferences.OnSharedPreferenceChangeListener {
  private val handler = Handler(Looper.getMainLooper())
  private var overlay: View? = null
  private var foreground = ""
  private val expiry = Runnable { FocusStore.expire(this); updateShield() }
  override fun onServiceConnected() {
    FocusStore.prefs(this).registerOnSharedPreferenceChangeListener(this)
    updateShield()
  }
  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val name = event.packageName?.toString() ?: return
    // Ignore our overlay's own events; returning to the actual Grove Activity still removes the shield.
    if (name == packageName && overlay != null && event.className?.toString()?.endsWith(".MainActivity") != true) return
    foreground = name
    updateShield()
  }
  override fun onSharedPreferenceChanged(p: SharedPreferences?, key: String?) { handler.post { updateShield() } }
  private fun updateShield() {
    handler.removeCallbacks(expiry)
    val left = FocusStore.protectionEnd(this) - System.currentTimeMillis()
    // Reevaluate at least once per minute even with no window event, so quiet hours can begin.
    handler.postDelayed(expiry, if (left > 0) minOf(left + 50, 60_000L) else 15_000L)
    if (left <= 0) { hideShield(); return }
    if (FocusStore.shouldShield(this, foreground)) showShield() else hideShield()
  }
  private fun showShield() {
    if (overlay != null) return
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
      setPadding(48, 48, 48, 48); setBackgroundColor(Color.rgb(250, 249, 243))
    }
    fun line(value: String, size: Float) = TextView(this).apply { text = value; textSize = size; gravity = Gravity.CENTER; setTextColor(Color.rgb(32,61,50)); setPadding(0,16,0,16) }
    root.addView(line("Let your focus grow.", 28f))
    root.addView(line("You chose to keep this app outside your focus time. A focus session or scheduled quiet window is active.", 18f))
    root.addView(Button(this).apply {
      text = "Return to Grove"
      setOnClickListener { hideShield(); packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)) } }
    })
    root.addView(line("Open Grove to end your session or change quiet hours. You can also disable protection in Accessibility settings.", 14f))
    val params = WindowManager.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.OPAQUE)
    try { (getSystemService(WINDOW_SERVICE) as WindowManager).addView(root, params); overlay = root } catch (_: Exception) { overlay = null }
  }
  private fun hideShield() { overlay?.let { try { (getSystemService(WINDOW_SERVICE) as WindowManager).removeView(it) } catch (_: Exception) {} }; overlay = null }
  override fun onInterrupt() { hideShield() }
  override fun onDestroy() { handler.removeCallbacksAndMessages(null); FocusStore.prefs(this).unregisterOnSharedPreferenceChangeListener(this); hideShield(); super.onDestroy() }
}
