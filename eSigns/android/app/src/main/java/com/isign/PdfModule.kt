package com.isign

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class PdfModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "PdfModule"

  @ReactMethod
  fun printHtml(htmlContent: String, jobName: String, promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Cannot open PDF dialog without an active screen.")
      return
    }

    Handler(Looper.getMainLooper()).post {
      try {
        val webView = WebView(activity)
        webView.webViewClient = object : WebViewClient() {
          override fun onPageFinished(view: WebView?, url: String?) {
            try {
              val printManager = activity.getSystemService(Context.PRINT_SERVICE) as PrintManager
              val printAdapter = webView.createPrintDocumentAdapter(jobName)
              val attributes = PrintAttributes.Builder()
                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                .build()
              printManager.print(jobName, printAdapter, attributes)
              promise.resolve(true)
            } catch (e: Exception) {
              promise.reject("PRINT_ERROR", e.message ?: "Failed to start PDF print job.")
            }
          }
        }
        webView.loadDataWithBaseURL(null, htmlContent, "text/html", "UTF-8", null)
      } catch (e: Exception) {
        promise.reject("WEBVIEW_ERROR", e.message ?: "Failed to render PDF.")
      }
    }
  }
}

