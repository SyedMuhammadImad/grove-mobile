package expo.modules.grovefocus

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle

// Read-only destination when Android opens this automatic rule's configuration.
class QuietInfoActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    AlertDialog.Builder(this)
      .setTitle("Grove focus")
      .setMessage("Grove uses Do Not Disturb during focus timers. Open Quiet mode on Grove’s Focus screen to change it. Choose allowed apps in your phone’s notification settings.")
      .setPositiveButton("Open Grove") { _, _ ->
        packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it) }
      }
      .setNegativeButton("Close",null)
      .setOnDismissListener { finish() }
      .show()
  }
}
