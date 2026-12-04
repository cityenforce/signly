package com.isign

import android.app.DownloadManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.pdf.PdfDocument
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.view.View
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.app.NotificationCompat
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream

class DownloadModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DownloadModule"

  @ReactMethod
  fun saveCsvWithNotification(csvContent: String, filename: String, promise: Promise) {
    try {
      val context = reactApplicationContext
      val safeName = if (filename.endsWith(".csv", ignoreCase = true)) filename else "$filename.csv"
      val bytes = csvContent.toByteArray(Charsets.UTF_8)

      val fileUri: Uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val values = ContentValues().apply {
          put(MediaStore.Downloads.DISPLAY_NAME, safeName)
          put(MediaStore.Downloads.MIME_TYPE, "text/csv")
          put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
          put(MediaStore.Downloads.IS_PENDING, 1)
        }
        val resolver = context.contentResolver
        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
          ?: throw IllegalStateException("Could not create download entry")
        resolver.openOutputStream(uri)?.use { out ->
          out.write(bytes)
          out.flush()
        } ?: throw IllegalStateException("Could not open download output stream")

        values.clear()
        values.put(MediaStore.Downloads.IS_PENDING, 0)
        resolver.update(uri, values, null, null)
        uri
      } else {
        val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        if (!dir.exists()) dir.mkdirs()
        val outFile = File(dir, safeName)
        FileOutputStream(outFile).use { out ->
          out.write(bytes)
          out.flush()
        }
        FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)
      }

      postDownloadNotification(context, safeName, fileUri, "text/csv", "CSV Downloaded")

      val res = Arguments.createMap().apply {
        putString("uri", fileUri.toString())
        putString("filename", safeName)
      }
      promise.resolve(res)
    } catch (e: Exception) {
      promise.reject("DOWNLOAD_ERROR", e.message ?: "Failed to save CSV", e)
    }
  }

  @ReactMethod
  fun savePdfWithNotification(htmlContent: String, filename: String, promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Cannot generate PDF without an active screen.")
      return
    }
    val safeName = if (filename.endsWith(".pdf", ignoreCase = true)) filename else "$filename.pdf"

    Handler(Looper.getMainLooper()).post {
      try {
        val webView = WebView(activity)
        webView.settings.javaScriptEnabled = false
        val pageWidth = 595
        val pageHeight = 842
        webView.layout(0, 0, pageWidth, pageHeight)

        webView.webViewClient = object : WebViewClient() {
          override fun onPageFinished(view: WebView?, url: String?) {
            Handler(Looper.getMainLooper()).postDelayed({
              try {
                val widthSpec = View.MeasureSpec.makeMeasureSpec(pageWidth, View.MeasureSpec.EXACTLY)
                val heightSpec = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
                webView.measure(widthSpec, heightSpec)
                val measuredHeight = maxOf(pageHeight, webView.measuredHeight)
                webView.layout(0, 0, pageWidth, measuredHeight)

                val pdfDoc = PdfDocument()
                val pageInfo = PdfDocument.PageInfo.Builder(pageWidth, measuredHeight, 1).create()
                val page = pdfDoc.startPage(pageInfo)
                webView.draw(page.canvas)
                pdfDoc.finishPage(page)

                val context = reactApplicationContext
                val fileUri: Uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                  val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    put(MediaStore.Downloads.IS_PENDING, 1)
                  }
                  val resolver = context.contentResolver
                  val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw IllegalStateException("Could not create PDF download entry")
                  resolver.openOutputStream(uri)?.use { out ->
                    pdfDoc.writeTo(out)
                    out.flush()
                  } ?: throw IllegalStateException("Could not open PDF output stream")

                  values.clear()
                  values.put(MediaStore.Downloads.IS_PENDING, 0)
                  resolver.update(uri, values, null, null)
                  uri
                } else {
                  val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                  if (!dir.exists()) dir.mkdirs()
                  val outFile = File(dir, safeName)
                  FileOutputStream(outFile).use { out ->
                    pdfDoc.writeTo(out)
                    out.flush()
                  }
                  FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)
                }

                pdfDoc.close()
                postDownloadNotification(context, safeName, fileUri, "application/pdf", "PDF Downloaded")

                val res = Arguments.createMap().apply {
                  putString("uri", fileUri.toString())
                  putString("filename", safeName)
                }
                promise.resolve(res)
              } catch (e: Exception) {
                promise.reject("PDF_DOWNLOAD_ERROR", e.message ?: "Failed to save PDF", e)
              }
            }, 300)
          }
        }

        webView.loadDataWithBaseURL(null, htmlContent, "text/html", "UTF-8", null)
      } catch (e: Exception) {
        promise.reject("PDF_WEBVIEW_ERROR", e.message ?: "Failed to render PDF", e)
      }
    }
  }

  private fun postDownloadNotification(
    context: Context,
    filename: String,
    fileUri: Uri,
    mimeType: String,
    title: String
  ) {
    val channelId = "isign_downloads_v2"
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val audioAttrs = AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
        .build()
      val channel = NotificationChannel(
        channelId,
        "i-Sign Downloads",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Notifications for exported i-Sign files"
        setSound(soundUri, audioAttrs)
        enableVibration(true)
      }
      manager.createNotificationChannel(channel)
    }

    val viewIntent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(fileUri, mimeType)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    val launchIntent: Intent = if (viewIntent.resolveActivity(context.packageManager) != null) {
      Intent.createChooser(viewIntent, "Open $filename").apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
    } else {
      Intent(DownloadManager.ACTION_VIEW_DOWNLOADS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
    }

    val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    } else {
      PendingIntent.FLAG_UPDATE_CURRENT
    }
    val pendingIntent = PendingIntent.getActivity(
      context,
      (System.currentTimeMillis() % Int.MAX_VALUE).toInt(),
      launchIntent,
      flags
    )

    val notification = NotificationCompat.Builder(context, channelId)
      .setSmallIcon(android.R.drawable.stat_sys_download_done)
      .setContentTitle(title)
      .setContentText("$filename — Tap to open")
      .setAutoCancel(true)
      .setSound(soundUri)
      .setDefaults(NotificationCompat.DEFAULT_ALL)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setContentIntent(pendingIntent)
      .build()

    manager.notify((System.currentTimeMillis() % Int.MAX_VALUE).toInt(), notification)
  }
}

