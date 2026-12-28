package expo.modules.grovefocus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertNotNull
import org.junit.Test

class WidgetTimerTest {
  private val timer = WidgetTimer.Snapshot(1_000L, 601_000L, 600_000L, 300_000L, "countdown", 0L, 0L)

  @Test fun switchesAtTargetAndStopsAtDeadline() {
    assertEquals(301_000L, WidgetTimer.display(timer, 300_999L).refreshAt)
    assertEquals("Extra focus", WidgetTimer.display(timer, 301_000L).label)
    assertEquals("Ready · open Grove to save", WidgetTimer.display(timer, 601_000L).label)
  }

  @Test fun pauseFreezesForAtMostFiveMinutes() {
    val paused = timer.copy(pausedAt = 61_000L)
    assertNotNull(WidgetTimer.display(paused, 360_999L).frozen)
    assertNull(WidgetTimer.display(paused, 361_000L).frozen)
    assertEquals("Ready · open Grove to save", WidgetTimer.display(paused, 901_000L).label)
  }

  @Test fun rejectsInvalidSnapshots() {
    assertEquals("Open Grove to refresh", WidgetTimer.display(timer.copy(duration = 0L), 5_000L).label)
  }
}
