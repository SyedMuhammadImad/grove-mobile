# Quiet mode on Android

In Grove 0.9.5 on Android 10 or later, open Focus → Quiet mode. Allow Do Not Disturb and, if asked, timer alarms. Return to Grove and tap Turn on quiet mode. This choice stays on this phone. You can turn it off during a timer.

Choose allowed apps opens Android settings. Look for Apps under Do Not Disturb or Grove focus. On some phones, open an app’s notification settings and look for Override Do Not Disturb instead. Android controls these options. Exceptions can affect other modes or be limited by another active mode. Grove does not collect an installed app list or read messages.

The timer uses a Grove focus automatic rule. It allows media, alarms, starred and repeat callers by default. Android can still deliver critical alerts. The rule covers pauses and stops at the original target before extra time. A stopwatch has a three-hour focus limit. Breaks have no rule. Grove schedules an Android alarm to end the rule with the screen locked. Force-stopping Grove or changing special permissions can interrupt cleanup. If necessary, turn off Grove focus in Android settings.

## Checks on a physical phone before publication

Use two unrelated apps with working, audible notifications and no existing exceptions. Keep personal messages private. Leave device security protections on.

1. With Quiet mode off, verify both test apps sound as usual. Decline each setup permission in turn. Verify the timer still runs and Grove does not report a scheduled rule.
2. Allow setup, choose only app A as an exception and start 25 minutes. Send a test alert to each app. A should alert, B should stay quiet, and both should open. Remove A and repeat. Test with the screen locked.
3. Pause and resume. Check that quiet time moves with the countdown. Stop early and verify both apps return to their earlier behavior. Repeat with a natural finish in the background and check alerts before opening Grove.
4. Repeat with a separate Do Not Disturb mode already on. Verify the other mode remains on after Grove ends. Check user overrides, revoked permissions, reboot, and rapid consecutive timers. Record phone model, OS version, exceptions, and observed results.
5. Verify an extended timer goes quiet only until the goal, a break allows alerts and a new focus period silences them again.

Automated timer tests and APK checks cannot establish actual alert delivery on a phone.
