package expo.modules.grovefocus

import java.net.IDN
import java.net.URI
import java.util.Locale

internal object SiteRules {
  const val MAX_RULES = 50
  fun host(raw: String): String? {
    val value = raw.trim()
    if (value.isEmpty() || value.length > 2048 || value.any { it.isWhitespace() || it.isISOControl() } || '\\' in value) return null
    return try {
      val uri = URI(if (value.contains("://")) value else "https://$value")
      if (uri.scheme?.lowercase(Locale.ROOT) !in setOf("https", "http") || uri.rawUserInfo != null) return null
      val authority = uri.rawAuthority ?: return null
      if ('@' in authority || '%' in authority || authority.count { it == ':' } > 1) return null
      if (':' in authority && authority.substringAfter(':').toIntOrNull()?.let { it in 1..65535 } != true) return null
      val name = IDN.toASCII(authority.substringBefore(':').removeSuffix("."), IDN.USE_STD3_ASCII_RULES).lowercase(Locale.ROOT)
      val labels = name.split('.')
      if (name.length > 253 || labels.size < 2 || labels.any { it.isEmpty() || it.length > 63 || it.startsWith('-') || it.endsWith('-') } ||
        labels.last().all { it.isDigit() } || !name.all { it in 'a'..'z' || it in '0'..'9' || it == '-' || it == '.' }) null else name
    } catch (_: Exception) { null }
  }
  fun rules(values: List<String>): Set<String> {
    require(values.size <= MAX_RULES) { "Use at most 50 website rules" }
    return values.map { requireNotNull(host(it)) { "Use a domain such as youtube.com; spaces, credentials and local addresses are unsupported" } }.toSet()
  }
  fun blocked(host: String, rules: Set<String>): Boolean = rules.any { host == it || host.endsWith(".$it") }
}
