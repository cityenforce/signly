package com.isign

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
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

      postDownloadNotification(context, safeName, fileUri)

      val res = Arguments.createMap().apply {
        putString("uri", fileUri.toString())
        putString("filename", safeName)
      }
      promise.resolve(res)
    } catch (e: Exception) {
      promise.reject("DOWNLOAD_ERROR", e.message ?: "Failed to save CSV", e)
    }
  }

  private fun postDownloadNotification(context: Context, filename: String, fileUri: Uri) {
    val channelId = "isign_downloads"
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        channelId,
        "i-Sign Downloads",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Notifications for exported CSV reports"
      }
      manager.createNotificationChannel(channel)
    }

    val viewIntent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(fileUri, "text/csv")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    val chooser = Intent.createChooser(viewIntent, "Open $filename").apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    } else {
      PendingIntent.FLAG_UPDATE_CURRENT
    }
    val pendingIntent = PendingIntent.getActivity(
      context,
      (System.currentTimeMillis() % Int.MAX_VALUE).toInt(),
      chooser,
      flags
    )

    val notification = NotificationCompat.Builder(context, channelId)
      .setSmallIcon(android.R.drawable.stat_sys_download_done)
      .setContentTitle("CSV Downloaded")
      .setContentText("$filename — Tap to open")
      .setAutoCancel(true)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setContentIntent(pendingIntent)
      .build()

    manager.notify((System.currentTimeMillis() % Int.MAX_VALUE).toInt(), notification)
  }
}

