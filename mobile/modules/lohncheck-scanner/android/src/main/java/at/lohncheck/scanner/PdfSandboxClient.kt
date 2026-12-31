package at.lohncheck.scanner

import android.annotation.TargetApi
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.os.Message
import android.os.Messenger
import android.os.SystemClock
import android.system.Os
import android.system.OsConstants
import java.util.UUID
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

@TargetApi(35)
internal object PdfSandboxClient {
  private val busy = AtomicBoolean(false)
  fun extract(context: Context, uri: Uri, kind: String, expected: Int, requested: Int): Map<String, Any> {
    check(Looper.myLooper() != Looper.getMainLooper()) // Never block the UI thread.
    PdfSandboxProtocol.checkRequest(expected, requested)
    require(kind == "pdf" || kind == "image")
    check(busy.compareAndSet(false, true))
    try {
      val ctx = context.applicationContext
      // Provider open is outside the IPC timeout; may block in an uncooperative provider.
      val descriptor = ctx.contentResolver.openFileDescriptor(uri, "r") ?: error("Keine Dateireferenz.")
      descriptor.use { fd ->
        val stat = Os.fstat(fd.fileDescriptor)
        require(OsConstants.S_ISREG(stat.st_mode))
        require((Os.fcntlInt(fd.fileDescriptor, OsConstants.F_GETFL, 0) and OsConstants.O_ACCMODE) == OsConstants.O_RDONLY)
        PdfPolicy.checkSize(stat.st_size, expected)
        val start = SystemClock.elapsedRealtime()
        fun remaining(): Long = (PdfSandboxProtocol.TIMEOUT_MS - (SystemClock.elapsedRealtime() - start)).also { check(it > 0) }
        val connectionReady = CompletableFuture<IBinder>()
        val result = CompletableFuture<Map<String, Any>>()
        fun fail() {
          connectionReady.completeExceptionally(IllegalStateException("Scanner nicht verfügbar."))
          result.completeExceptionally(IllegalStateException("Scanner nicht verfügbar."))
        }
        val connection = object : ServiceConnection {
          override fun onServiceConnected(name: ComponentName, service: IBinder) { connectionReady.complete(service) }
          override fun onServiceDisconnected(name: ComponentName) { fail() }
          override fun onBindingDied(name: ComponentName) { fail() }
          override fun onNullBinding(name: ComponentName) { fail() }
        }
        val replyThread = HandlerThread("lohncheck-pdf-reply").apply { start() }
        var bindingAttempted = false
        try {
          val reply = Messenger(Handler(replyThread.looper) { msg ->
            if (result.isDone) return@Handler true
            try {
              require(msg.what == PdfSandboxProtocol.SUCCESS)
              val data = msg.data
              require(data.keySet() == setOf("text", "page", "pageCount", "method"))
              val text = data.getString("text") ?: error("Kein Text.")
              result.complete(PdfSandboxProtocol.response(text, data.getInt("page", -1), data.getInt("pageCount", -1), requested, data.getString("method") ?: error("Methode fehlt.")))
            } catch (_: Exception) { fail() }
            true
          })
          // Unique isolated instance per scan, never a shared service. No URI in Intent or IPC.
          bindingAttempted = true
          val bound = ctx.bindIsolatedService(Intent(ctx, PdfSandboxService::class.java), Context.BIND_AUTO_CREATE,
            PdfSandboxProtocol.instanceName(UUID.randomUUID()), ctx.mainExecutor, connection)
          check(bound)
          val remote = Messenger(connectionReady.get(remaining(), TimeUnit.MILLISECONDS))
          val request = Message.obtain(null, PdfSandboxProtocol.REQUEST).apply {
            replyTo = reply
            data = Bundle().apply {
              putParcelable("descriptor", fd)
              putInt("expected", expected)
              putInt("requested", requested)
              putString("kind", kind)
            }
          }
          remote.send(request)
          return result.get(remaining(), TimeUnit.MILLISECONDS)
        } finally {
          if (bindingAttempted) try { ctx.unbindService(connection) } catch (_: Exception) {}
          replyThread.quit()
        }
      }
    } finally { busy.set(false) }
  }
}
