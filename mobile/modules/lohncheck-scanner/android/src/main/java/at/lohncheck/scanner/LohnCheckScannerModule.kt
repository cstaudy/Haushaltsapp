package at.lohncheck.scanner

import android.net.Uri
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// No parser in the app process. Missing isolation or IPC failure must fail closed.
class LohnCheckScannerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LohnCheckScanner")
    Constant("androidPdfContract") { 3 }
    AsyncFunction("extractPage") { raw: String, kind: String, expected: Int, requested: Int ->
      require(Build.VERSION.SDK_INT >= 35 && kind in setOf("pdf", "image")) { "Lokaler Dokumentimport benötigt Android 15." }
      try {
        require(raw.length <= 4096 && raw.none { it.code < 32 || it == '?' || it == '#' })
        val uri = Uri.parse(raw)
        require((uri.scheme == "file" && (uri.authority.isNullOrEmpty() || uri.authority == "localhost") && uri.path?.startsWith("/") == true) ||
                (uri.scheme == "content" && !uri.authority.isNullOrBlank() && !uri.path.isNullOrBlank()))
        val context = appContext.reactContext ?: error("Kein App-Kontext.")
        PdfSandboxClient.extract(context, uri, kind, expected, requested)
      } catch (_: Exception) { throw IllegalArgumentException("Isolierter PDF-Textimport fehlgeschlagen.") }
    }
  }
}
