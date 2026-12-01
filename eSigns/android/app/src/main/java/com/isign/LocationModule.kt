package com.isign

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class LocationModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "LocationModule"

  @SuppressLint("MissingPermission")
  @ReactMethod
  fun getCurrentPosition(promise: Promise) {
    val ctx = reactApplicationContext
    val locationManager = ctx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    if (locationManager == null) {
      promise.reject("NO_LOCATION_MANAGER", "Location service is unavailable on this device.")
      return
    }

    val gpsEnabled = try { locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER) } catch (_: Exception) { false }
    val netEnabled = try { locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER) } catch (_: Exception) { false }

    if (!gpsEnabled && !netEnabled) {
      promise.reject("LOCATION_DISABLED", "Please enable GPS / Location Services on your device.")
      return
    }

    val handler = Handler(Looper.getMainLooper())
    var resolved = false

    val resolveLocation = { loc: Location ->
      if (!resolved) {
        resolved = true
        val map = Arguments.createMap()
        map.putDouble("latitude", loc.latitude)
        map.putDouble("longitude", loc.longitude)
        map.putDouble("accuracy", loc.accuracy.toDouble())
        promise.resolve(map)
      }
    }

    val listener = object : LocationListener {
      override fun onLocationChanged(location: Location) {
        try {
          locationManager.removeUpdates(this)
        } catch (_: Exception) {}
        resolveLocation(location)
      }
      override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
      override fun onProviderEnabled(provider: String) {}
      override fun onProviderDisabled(provider: String) {}
    }

    handler.post {
      try {
        if (gpsEnabled) {
          locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 0L, 0f, listener, Looper.getMainLooper())
        }
        if (netEnabled) {
          locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 0L, 0f, listener, Looper.getMainLooper())
        }

        // Timeout after 8 seconds: fall back to freshest lastKnownLocation if available
        handler.postDelayed({
          if (!resolved) {
            try {
              locationManager.removeUpdates(listener)
            } catch (_: Exception) {}

            val gpsLast = if (gpsEnabled) locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER) else null
            val netLast = if (netEnabled) locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER) else null
            val best = when {
              gpsLast != null && netLast != null -> if (gpsLast.time >= netLast.time) gpsLast else netLast
              gpsLast != null -> gpsLast
              else -> netLast
            }

            if (best != null) {
              resolveLocation(best)
            } else {
              resolved = true
              promise.reject("TIMEOUT", "Unable to acquire GPS fix. Please move to an open area and try again.")
            }
          }
        }, 8000)
      } catch (e: SecurityException) {
        if (!resolved) {
          resolved = true
          promise.reject("PERMISSION_DENIED", "Location permission denied.")
        }
      } catch (e: Exception) {
        if (!resolved) {
          resolved = true
          promise.reject("LOCATION_ERROR", e.message ?: "Failed to read location.")
        }
      }
    }
  }
}

