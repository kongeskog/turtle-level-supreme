package com.kongeskog.turtlelevel

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Bundle
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import java.util.Locale
import kotlin.math.atan2
import kotlin.math.sqrt

/**
 * CHELONIA PRIMUS IX — Native Android Host for Turtle Level Supreme.
 * Streams fused 100Hz IMU orientation (TYPE_ROTATION_VECTOR with gravity/accel fallback)
 * directly into the WebGL2 + 3D Canvas engine, and drives API-31-safe precision haptic waveforms.
 */
class MainActivity : Activity(), SensorEventListener {

    private lateinit var webView: WebView
    private lateinit var sensorManager: SensorManager
    private lateinit var vibrator: Vibrator

    private var rotSensor: Sensor? = null
    private var gravSensor: Sensor? = null
    private var accelSensor: Sensor? = null

    private val rotMatrix = FloatArray(9)
    private val orientVals = FloatArray(3)

    @Volatile private var hasRotVector = false
    @Volatile private var lastRollDeg = 0.0
    @Volatile private var lastPitchDeg = 0.0
    @Volatile private var lastAzimuthDeg = 0.0
    @Volatile private var lastGMag = 1.0
    @Volatile private var pageLoaded = false
    private var lastDispatchMs = 0L

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.statusBarColor = Color.parseColor("#050412")
        window.navigationBarColor = Color.parseColor("#050412")

        sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        rotSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        gravSensor = sensorManager.getDefaultSensor(Sensor.TYPE_GRAVITY)
        accelSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)

        val vibManager = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
        vibrator = vibManager.defaultVibrator

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#050412"))
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = true
                @Suppress("DEPRECATION")
                allowFileAccessFromFileURLs = true
                @Suppress("DEPRECATION")
                allowUniversalAccessFromFileURLs = true
                mediaPlaybackRequiresUserGesture = false
                cacheMode = WebSettings.LOAD_NO_CACHE
                userAgentString = "$userAgentString TurtleLevelAndroid/1.0"
            }
            addJavascriptInterface(AndroidBridge(), "AndroidLevelBridge")
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    pageLoaded = true
                }
            }
        }

        setContentView(webView)
        enableImmersiveBars()
        webView.loadUrl("file:///android_asset/www/index.html")
    }

    private fun enableImmersiveBars() {
        window.insetsController?.let { ctrl ->
            ctrl.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
            ctrl.systemBarsBehavior =
                WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enableImmersiveBars()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        rotSensor?.let {
            sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME)
        }
        gravSensor?.let {
            sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME)
        }
        accelSensor?.let {
            sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME)
        }
    }

    override fun onPause() {
        sensorManager.unregisterListener(this)
        webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        sensorManager.unregisterListener(this)
        webView.destroy()
        super.onDestroy()
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    override fun onSensorChanged(event: SensorEvent) {
        when (event.sensor.type) {
            Sensor.TYPE_ROTATION_VECTOR -> {
                hasRotVector = true
                SensorManager.getRotationMatrixFromVector(rotMatrix, event.values)
                SensorManager.getOrientation(rotMatrix, orientVals)
                val az = ((Math.toDegrees(orientVals[0].toDouble()) + 360.0) % 360.0)
                val pitch = -Math.toDegrees(orientVals[1].toDouble())
                val roll = Math.toDegrees(orientVals[2].toDouble())
                lastAzimuthDeg = az
                lastPitchDeg = pitch
                lastRollDeg = roll
                dispatchSensorToJs()
            }
            Sensor.TYPE_GRAVITY, Sensor.TYPE_ACCELEROMETER -> {
                val ax = event.values[0].toDouble()
                val ay = event.values[1].toDouble()
                val az = event.values[2].toDouble()
                val g = sqrt(ax * ax + ay * ay + az * az)
                if (event.sensor.type == Sensor.TYPE_ACCELEROMETER && g > 0.1) {
                    lastGMag = g / SensorManager.GRAVITY_EARTH.toDouble()
                }
                if (!hasRotVector && g > 0.5) {
                    lastRollDeg = Math.toDegrees(atan2(-ax, az))
                    lastPitchDeg = Math.toDegrees(atan2(ay, sqrt(ax * ax + az * az)))
                    dispatchSensorToJs()
                }
            }
        }
    }

    private fun dispatchSensorToJs() {
        if (!pageLoaded) return
        val now = SystemClock.elapsedRealtime()
        if (now - lastDispatchMs < 16L) return
        lastDispatchMs = now

        val js = String.format(
            Locale.US,
            "window.__onNativeSensor&&window.__onNativeSensor(%.3f,%.3f,%.2f,%.3f);",
            lastRollDeg, lastPitchDeg, lastAzimuthDeg, lastGMag
        )
        webView.post {
            if (pageLoaded) webView.evaluateJavascript(js, null)
        }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun haptic(kind: String) {
            if (!vibrator.hasVibrator()) return
            // Strictly API 31 safe (no API 33 VibrationAttributes overload!)
            val effect = when (kind) {
                "tick" -> VibrationEffect.createOneShot(10L, 70)
                "fine" -> VibrationEffect.createOneShot(14L, 120)
                "lock" -> VibrationEffect.createWaveform(
                    longArrayOf(0L, 40L, 28L, 85L, 28L, 60L),
                    intArrayOf(0, 180, 0, 255, 0, 200),
                    -1
                )
                "ascend" -> VibrationEffect.createWaveform(
                    longArrayOf(0L, 55L, 30L, 75L, 30L, 140L),
                    intArrayOf(0, 160, 0, 220, 0, 255),
                    -1
                )
                "sabotage" -> VibrationEffect.createWaveform(
                    longArrayOf(0L, 26L, 24L, 34L),
                    intArrayOf(0, 165, 0, 210),
                    -1
                )
                else -> VibrationEffect.createOneShot(12L, 90)
            }
            try {
                vibrator.vibrate(effect)
            } catch (_: Throwable) {
            }
        }
    }
}
