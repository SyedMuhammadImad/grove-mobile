package expo.modules.grovefocus

import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GroveFocusModule : Module() {
  private fun context(): Context = appContext.reactContext ?: throw IllegalStateException("Grove is not ready")
  override fun definition() = ModuleDefinition {
    Name("GroveFocus")
    AsyncFunction("quietTimer") { action: String, session: String, end: Double ->
      if (android.os.Build.VERSION.SDK_INT < 29) mapOf("supported" to false)
      else synchronized(QuietTimer.lock) { QuietTimer(context()).run(action, session, end.toLong()) }
    }
    AsyncFunction("updateWidget") { raw: String -> GroveWidget.update(context(), raw) }
    AsyncFunction("authorizeUsage") {
      val c = context()
      c.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    AsyncFunction("getUsageReport") { days: Int -> UsageReport.read(context(), days) }
  }
}
