package at.lohncheck.scanner

import android.annotation.TargetApi
import android.app.Service
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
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
import android.system.OsConstants.SEEK_SET
import androidx.exifinterface.media.ExifInterface
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions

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
      require(data.keySet() == setOf("descriptor", "expected", "requested", "kind"))
      val expected = data.getInt("expected", -1)
      val requested = data.getInt("requested", -1)
      val kind = data.getString("kind") ?: error("Kein Dokumenttyp.")
      require(kind == "pdf" || kind == "image")
      PdfSandboxProtocol.checkRequest(expected, requested)
      val input = fd ?: error("Keine Datei.")
      // extract closes the descriptor even on constructor failure.
      fd = null
      val output = extract(input, kind, expected, requested)
      reply.send(Message.obtain(null, PdfSandboxProtocol.SUCCESS).apply {
        this.data = Bundle().apply {
          putString("text", output["text"] as String)
          putInt("page", output["page"] as Int)
          putInt("pageCount", output["pageCount"] as Int)
          putString("method", output["method"] as String)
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
  private fun extract(descriptor: ParcelFileDescriptor, kind: String, expected: Int, requested: Int): Map<String, Any> {
    var renderer: PdfRenderer? = null
    val initial: Long
    try {
      val stat = Os.fstat(descriptor.fileDescriptor)
      require(OsConstants.S_ISREG(stat.st_mode))
      require((Os.fcntlInt(descriptor.fileDescriptor, OsConstants.F_GETFL, 0) and OsConstants.O_ACCMODE) == OsConstants.O_RDONLY)
      initial = stat.st_size
      PdfPolicy.checkSize(initial, expected)
      val header = ByteArray(5)
      if (kind == "pdf") require(Os.pread(descriptor.fileDescriptor, header, 0, header.size, 0L) == header.size && header.contentEquals("%PDF-".toByteArray(Charsets.US_ASCII)))
      if (kind == "pdf") renderer = PdfRenderer(descriptor)
    } catch (e: Exception) {
      try { descriptor.close() } catch (_: Exception) {}
      throw e
    }
    if (kind == "image") {
      var bitmap: Bitmap? = null
      try {
        val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
        android.graphics.BitmapFactory.decodeFileDescriptor(descriptor.fileDescriptor, null, bounds)
        require(bounds.outWidth > 0 && bounds.outHeight > 0 && bounds.outWidth.toLong() * bounds.outHeight <= 40_000_000L)
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / sample > 3000) sample *= 2
        val orientation = try {
          ExifInterface(descriptor.fileDescriptor).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        } catch (_: Exception) {
          ExifInterface.ORIENTATION_NORMAL
        }
        Os.lseek(descriptor.fileDescriptor, 0, SEEK_SET)
        val decoded = android.graphics.BitmapFactory.decodeFileDescriptor(
          descriptor.fileDescriptor,
          null,
          android.graphics.BitmapFactory.Options().apply { inSampleSize = sample }
        ) ?: error("Bild nicht lesbar.")
        bitmap = decoded
        val upright = orient(decoded, orientation)
        if (upright !== decoded) {
          decoded.recycle()
          bitmap = upright
        }
        val output = recognize(upright, 1, 1, 0, "image-ocr")
        require(Os.fstat(descriptor.fileDescriptor).st_size == initial)
        return output
      } finally {
        bitmap?.recycle()
        descriptor.close()
      }
    }
    renderer!!.use { pdf ->
      val count = pdf.pageCount
      val index = PdfPolicy.pageIndex(count, requested)
      val page = pdf.openPage(index)
      val output = try {
        val direct = try { PdfPolicy.text(page.textContents.asSequence().map { it.text }) } catch (_: Exception) { "" }
        if (direct.isNotBlank()) mapOf("text" to direct, "page" to index + 1, "pageCount" to count, "method" to "pdf-text") else {
          val scale = minOf(2f, 2600f / maxOf(page.width, page.height).coerceAtLeast(1))
          val bitmap = Bitmap.createBitmap((page.width * scale).toInt().coerceAtLeast(1), (page.height * scale).toInt().coerceAtLeast(1), Bitmap.Config.ARGB_8888)
          try { Canvas(bitmap).drawColor(Color.WHITE); page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY); recognize(bitmap, index + 1, count, requested, "pdf-ocr") } finally { bitmap.recycle() }
        }
      } finally { page.close() }
      require(Os.fstat(descriptor.fileDescriptor).st_size == initial)
      return output
    }
  }

  private fun orient(bitmap: Bitmap, orientation: Int): Bitmap {
    val matrix = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.setScale(-1f, 1f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.setRotate(180f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.setScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> { matrix.setRotate(90f); matrix.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.setRotate(90f)
      ExifInterface.ORIENTATION_TRANSVERSE -> { matrix.setRotate(270f); matrix.postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.setRotate(270f)
      else -> return bitmap
    }
    return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
  }

  private fun recognize(bitmap: Bitmap, page: Int, count: Int, requested: Int, method: String): Map<String, Any> {
    val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    try {
      val text = Tasks.await(recognizer.process(InputImage.fromBitmap(bitmap, 0)), 10, java.util.concurrent.TimeUnit.SECONDS).text
      return PdfSandboxProtocol.response(text, page, count, requested, method)
    } finally { recognizer.close() }
  }

  override fun onDestroy() {
    worker?.quitSafely()
    super.onDestroy()
    // Unique process, no other app services should run here. Never kill a non-isolated process.
    if (Build.VERSION.SDK_INT >= 35 && Process.isIsolated()) Process.killProcess(Process.myPid())
  }
}
