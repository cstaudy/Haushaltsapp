package at.lohncheck.scanner

// Independently testable IPC boundary rules. No Android types here.
internal object PdfSandboxProtocol {
  const val REQUEST = 1
  const val SUCCESS = 2
  const val FAILURE = 3
  const val TIMEOUT_MS = 20_000L
  const val WORKER_LIMIT_MS = 15_000L
  fun instanceName(id: java.util.UUID): String = "scan_" + id.toString().replace("-", "")
  fun checkRequest(expected: Int, requested: Int) {
    require(expected >= 0 && expected.toLong() <= PdfPolicy.MAX_BYTES)
    require(requested in 0..PdfPolicy.MAX_PAGES)
  }
  fun response(text: String, page: Int, count: Int, requested: Int, method: String): Map<String, Any> {
    require(method in setOf("pdf-text", "pdf-ocr", "image-ocr"))
    require(if (method == "image-ocr") page == 1 && count == 1 && requested == 0 else PdfPolicy.pageIndex(count, requested) + 1 == page)
    val checked = PdfPolicy.text(sequenceOf(text))
    return mapOf("text" to checked, "page" to page, "pageCount" to count, "method" to method)
  }
}
