package expo.modules.grovefocus

import android.annotation.TargetApi
import android.app.AlarmManager
import android.app.AutomaticZenRule
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.service.notification.Condition
import android.service.notification.ZenPolicy

/** A rule owned by Grove. Never change a user's manual DND switch or global policy. */
@TargetApi(29)
internal class QuietTimer(private val c: Context) {
  private val nm = requireNotNull(c.getSystemService(NotificationManager::class.java))
  private val alarms = requireNotNull(c.getSystemService(AlarmManager::class.java))
  private val prefs = c.getSharedPreferences("grove_quiet", Context.MODE_PRIVATE)
  private val uri = Uri.parse("condition://${c.packageName}/focus")
  private val config = ComponentName(c, QuietInfoActivity::class.java)
  private val access get() = nm.isNotificationPolicyAccessGranted
  private val exact get() = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()
  private val ruleId get() = prefs.getString("id", null)
  private val until get() = prefs.getLong("until", 0)
  private val enabled get() = prefs.getBoolean("enabled", false)
  private fun owned(): String? {
    if (!access) return null
    val id = ruleId ?: return null
    val rule = nm.getAutomaticZenRule(id) ?: return null
    return id.takeIf { rule.conditionId == uri && rule.configurationActivity == config }
  }
  private fun newRule(): String {
    val policy = ZenPolicy.Builder().disallowAllSounds().hideAllVisualEffects()
      .allowMedia(true).allowAlarms(true).allowRepeatCallers(true)
      .allowCalls(ZenPolicy.PEOPLE_TYPE_STARRED)
    if (Build.VERSION.SDK_INT >= 30) policy.allowConversations(ZenPolicy.CONVERSATION_SENDERS_NONE)
    if (Build.VERSION.SDK_INT >= 35) policy.allowPriorityChannels(true)
    val rule = AutomaticZenRule("Grove focus", null, config, uri, policy.build(),
      NotificationManager.INTERRUPTION_FILTER_PRIORITY, true)
    return checkNotNull(nm.addAutomaticZenRule(rule))
  }
  private fun signal(id: String, active: Boolean) {
    val state = if (active) Condition.STATE_TRUE else Condition.STATE_FALSE
    nm.setAutomaticZenRuleState(id, Condition(uri, "Grove focus timer", state))
  }
  private fun alarm(code: Int) = PendingIntent.getBroadcast(c, code,
    Intent(c, QuietExpiry::class.java).setAction(EXPIRE),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  private fun stop() {
    if (until == 0L) return
    // Keep the cleanup record if permission disappeared while the rule was on.
    if (!access) return
    owned()?.let { signal(it, false) }
    check(prefs.edit().remove("session").remove("until").remove("elapsedEnd").commit())
    alarms.cancel(alarm(701))
    alarms.cancel(alarm(702))
  }
  fun expire(reset: Boolean) {
    if (until == 0L) return
    if (reset || !enabled || !exact || System.currentTimeMillis() >= until ||
      SystemClock.elapsedRealtime() >= prefs.getLong("elapsedEnd", 0)) stop()
  }
  private fun sync(session: String, end: Long) {
    val now = System.currentTimeMillis()
    if (!enabled || !access || !exact || session.isBlank() || end <= now || end - now > 185 * 60000L) {
      stop()
      return
    }
    val id = owned()
    if (id == null || nm.getAutomaticZenRule(id)?.isEnabled != true) {
      stop()
      return
    }
    val same = session == prefs.getString("session", null)
    if (same && until == end) return // Respect an in-session override in Android Settings.
    if (!same) stop()
    val elapsedEnd = SystemClock.elapsedRealtime() + (end - now)
    try {
      // Arm the native cutoff before enabling quiet mode. The second, inexact
      // alarm survives revocation of exact-alarm access on supported devices.
      alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, elapsedEnd, alarm(701))
      alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, elapsedEnd + 60000, alarm(702))
      check(prefs.edit().putLong("until",end).putLong("elapsedEnd",elapsedEnd)
        .putString("session",session).commit())
      if (!same) signal(id,true)
    } catch (e: Exception) {
      stop()
      throw e
    }
  }
  private fun open(vararg intents: Intent) {
    for (intent in intents) {
      try {
        c.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        return
      } catch (_: android.content.ActivityNotFoundException) {
      } catch (_: SecurityException) {}
    }
    error("This phone has no matching settings screen.")
  }

  fun run(action: String, session: String, end: Long): Map<String,Boolean> {
    when (action) {
      "access" -> open(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
      "alarms" -> if (Build.VERSION.SDK_INT >= 31)
        open(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${c.packageName}")))
      "apps" -> {
        val id = owned()
        val priority = Intent(Settings.ACTION_ZEN_MODE_PRIORITY_SETTINGS)
        val sound = Intent(Settings.ACTION_SOUND_SETTINGS)
        if (Build.VERSION.SDK_INT >= 35 && id != null) {
          open(Intent(Settings.ACTION_AUTOMATIC_ZEN_RULE_SETTINGS)
            .putExtra(Settings.EXTRA_AUTOMATIC_ZEN_RULE_ID, id), priority, sound)
        } else open(priority, sound)
      }
      "enable" -> {
        check(access && exact)
        val id = owned() ?: newRule()
        check(prefs.edit().putString("id",id).putBoolean("enabled",true).commit())
      }
      "disable" -> {
        check(prefs.edit().putBoolean("enabled",false).commit())
        stop()
      }
      "sync" -> sync(session,end)
      "status" -> expire(false)
      else -> error("Unknown quiet timer action")
    }
    val id = owned()
    val ready = id != null && nm.getAutomaticZenRule(id)?.isEnabled == true
    return mapOf("supported" to true, "access" to access, "exact" to exact,
      "enabled" to enabled, "ready" to ready, "configured" to (id != null),
      "scheduled" to (until > 0L), "perMode" to (Build.VERSION.SDK_INT >= 35))
  }
  companion object {
    const val EXPIRE = "expo.modules.grovefocus.QUIET_END"
    val lock = Any()
  }
}

class QuietExpiry : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (Build.VERSION.SDK_INT < 29) return
    synchronized(QuietTimer.lock) {
      try {
        QuietTimer(context).expire(intent.action == Intent.ACTION_BOOT_COMPLETED ||
          intent.action == Intent.ACTION_MY_PACKAGE_REPLACED)
      } catch (_: Exception) { /* Keep the record to retry when Grove returns. */ }
    }
  }
}
