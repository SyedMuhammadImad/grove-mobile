package expo.modules.grovefocus

// Pure protection rules shared by native entry points and JVM regression tests.
internal object GuardSafety {
  fun canEnable(mode: String, appAuthorized: Boolean, appCount: Int, websiteAuthorized: Boolean, websiteCount: Int): Boolean =
    if (mode == "allowlist") appAuthorized && appCount > 0
    else (appAuthorized && appCount > 0) || (websiteAuthorized && websiteCount > 0)

  fun shieldAllowlist(app: String, selected: Set<String>, launchable: Set<String>): Boolean =
    selected.intersect(launchable).isNotEmpty() && app in launchable && app !in selected
}
