package expo.modules.grovefocus

import android.content.Context

internal object FocusStore {
  // Keep the previous widget snapshot readable on upgrade.
  fun prefs(context: Context) = context.getSharedPreferences("grove_focus_shield", Context.MODE_PRIVATE)
}
