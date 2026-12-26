package at.lohncheck.scanner

import android.annotation.TargetApi
import android.app.Service
import android.content.Intent
import android.graphics.pdf.PdfRenderer
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.os.Message
import android.os.Messenger
import android.os.ParcelFileDescriptor
import android.os.Process
import android.system.Os
import android.system.OsConstants

// Only this isolated process may instantiate PdfRenderer. No app data or provider URI passed.
class PdfSandboxService : Service() {
  private var worker: HandlerThread? = null
  private var used = false // accessed only on worker
  private val watchdog = Handler(Looper.getMainLooper())
  private val terminate = Runnable { if (Process.isIsolated()) Process.killProcess(Process.myPid()) }
  override fun onBind(intent: Intent?): IBinder? {
    if (Build.VERSION.SDK_INT < 35 || !Process.isIsolated()) return null
    val thread = HandlerThread("lohncheck-pdf-sandbox").apply { start() }
    worker = thread
    return Messenger(Handler(thread.looper) { message ->
      handle(message)
      true
    }).binder
  }

  @TargetApi(35)
  private fun handle(message: Message) {
    val reply = message.replyTo
    var fd: ParcelFileDescriptor? = null
    try {
      val data = message.data
      fd = data.getParcelable("descriptor", ParcelFileDescriptor::class.java)
      require(Process.isIsolated() && !used && message.what == PdfSandboxProtocol.REQUEST && reply != null)
      used = true
      watchdog.postDelayed(terminate, PdfSandboxProtocol.WORKER_LIMIT_MS)
      require(data.keySet() == setOf("descriptor", "expected", "requested"))
      val expected = data.getInt("expected", -1)
      val requested = data.getInt("requested", -1)
      PdfSandboxProtocol.checkRequest(expected, requested)
      val input = fd ?: error("Keine Datei.")
      // extract closes the descriptor even on constructor failure.
      fd = null
      val output = extract(input, expected, requested)
      reply.send(Message.obtain(null, PdfSandboxProtocol.SUCCESS).apply {
        this.data = Bundle().apply {
          putString("text", output["text"] as String)
          putInt("page", output["page"] as Int)
          putInt("pageCount", output["pageCount"] as Int)
        }
      })
    } catch (_: Exception) {
      try { reply?.send(Message.obtain(null, PdfSandboxProtocol.FAILURE)) } catch (_: Exception) {}
    } finally {
      try { fd?.close() } catch (_: Exception) {}
      // Keep watchdog armed until client unbinds; it also bounds hung parsing.
    }
  }

  @TargetApi(35)
  private fun extract(descriptor: ParcelFileDescriptor, expected: Int, requested: Int): Map<String, Any> {
    val renderer: PdfRenderer
    val initial: Long
    try {
      val stat = Os.fstat(descriptor.fileDescriptor)
      require(OsConstants.S_ISREG(stat.st_mode))
      require((Os.fcntlInt(descriptor.fileDescriptor, OsConstants.F_GETFL, 0) and OsConstants.O_ACCMODE) == OsConstants.O_RDONLY)
      initial = stat.st_size
      PdfPolicy.checkSize(initial, expected)
      val header = ByteArray(5)
      require(Os.pread(descriptor.fileDescriptor, header, 0, header.size, 0L) == header.size && header.contentEquals("%PDF-".toByteArray(Charsets.US_ASCII)))
      renderer = PdfRenderer(descriptor)
    } catch (e: Exception) {
      try { descriptor.close() } catch (_: Exception) {}
      throw e
    }
    renderer.use { pdf ->
      val count = pdf.pageCount
      val index = PdfPolicy.pageIndex(count, requested)
      val text = pdf.openPage(index).use { page -> PdfPolicy.text(page.textContents.asSequence().map { it.text }) }
      require(Os.fstat(descriptor.fileDescriptor).st_size == initial)
      return PdfSandboxProtocol.response(text, index + 1, count, requested)
    }
  }

  override fun onDestroy() {
    worker?.quitSafely()
    super.onDestroy()
    // Unique process, no other app services should run here. Never kill a non-isolated process.
    if (Build.VERSION.SDK_INT >= 35 && Process.isIsolated()) Process.killProcess(Process.myPid())
  }
}
