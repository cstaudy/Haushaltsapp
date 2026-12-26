package at.lohncheck.scanner

// Pure JVM policy; no Android dependencies. Only a single selected PDF page.
internal object PdfPolicy {
  const val MAX_BYTES = 8_000_000L
  const val MAX_PAGES = 10
  const val MAX_CHARS = 200_000
  fun checkSize(actual: Long, expected: Int) {
    require(actual in 1..MAX_BYTES && expected >= 0 && (expected == 0 || actual == expected.toLong())) { "Ungültige Dateigröße." }
  }
  fun pageIndex(count: Int, requested: Int): Int {
    require(count in 1..MAX_PAGES && (requested in 1..count || requested == 0 && count == 1)) { "PDF-Seite nicht eindeutig." }
    return if (requested == 0) 0 else requested - 1
  }
  fun text(parts: Sequence<String>): String {
    val out = StringBuilder()
    for (part in parts) {
      val sep = if (out.isEmpty()) 0 else 1
      require(part.length <= MAX_CHARS - out.length - sep) { "Text zu lang." }
      if (sep != 0) out.append('\n')
      out.append(part)
    }
    require(out.isNotBlank() && out.none { it.code < 32 && it != '\n' && it != '\r' && it != '\t' || it.code == 127 }) { "Keine gültige Textschicht." }
    return out.toString()
  }
}
