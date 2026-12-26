package expo.modules.grovefocus

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GuardSafetyTest {
  @Test fun websiteOnlyAllowlistCannotEnableAppShield() {
    assertFalse(GuardSafety.canEnable("allowlist", false, 0, true, 2))
    assertFalse(GuardSafety.canEnable("allowlist", true, 0, true, 2))
    assertTrue(GuardSafety.canEnable("blocklist", false, 0, true, 2))
  }

  @Test fun revokedPermissionOrRemovedLastAppCannotEnableProtection() {
    assertFalse(GuardSafety.canEnable("allowlist", false, 1, false, 0))
    assertFalse(GuardSafety.canEnable("allowlist", true, 0, false, 0))
    assertFalse(GuardSafety.canEnable("blocklist", true, 0, false, 0))
    assertTrue(GuardSafety.canEnable("allowlist", true, 1, false, 0))
  }

  @Test fun emptyAndStaleAllowlistNeverShieldsEveryLaunchableApp() {
    val installed = setOf("allowed", "other")
    assertFalse(GuardSafety.shieldAllowlist("other", emptySet(), installed))
    assertFalse(GuardSafety.shieldAllowlist("other", setOf("uninstalled"), installed))
    assertFalse(GuardSafety.shieldAllowlist("allowed", setOf("allowed"), installed))
    assertTrue(GuardSafety.shieldAllowlist("other", setOf("allowed"), installed))
    assertFalse(GuardSafety.shieldAllowlist("system", setOf("allowed"), installed))
  }
}
