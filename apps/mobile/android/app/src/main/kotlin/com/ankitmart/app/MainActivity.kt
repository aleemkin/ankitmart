package com.ankitmart.app

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/** The app's one screen, and the few Android things no plugin does (lib/core/device/native.dart). */
open class MainActivity : FlutterActivity() {
    /** Waiting for the answer to the notification question. Android can show only one at a time. */
    private val asking = mutableListOf<MethodChannel.Result>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        createOrdersChannel()
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "ankitmart/app")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "askNotifications" -> askNotifications(result)
                    "notificationsOn" -> result.success(notificationsOn())
                    "showIcon" ->
                        result.success(LauncherIcon.show(this, call.arguments as String))
                    "showSplash" -> result.success(showSplash(call.arguments as String))
                    "moveToBack" -> result.success(moveTaskToBack(true))
                    else -> result.notImplemented()
                }
            }
    }

    /**
     * The splash screen for the next time the app opens. From Android 12 it can follow the look at
     * once; before that it changes together with the launcher icon.
     */
    private fun showSplash(look: String): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return false
        val theme =
            when (look) {
                "holi" -> R.style.LaunchTheme_holi
                "eid" -> R.style.LaunchTheme_eid
                "ganesh" -> R.style.LaunchTheme_ganesh
                "navratri" -> R.style.LaunchTheme_navratri
                "diwali" -> R.style.LaunchTheme_diwali
                "christmas" -> R.style.LaunchTheme_christmas
                "newYear" -> R.style.LaunchTheme_newYear
                else -> R.style.LaunchTheme
            }
        splashScreen.setSplashScreenTheme(theme)
        return true
    }

    /** The API sends every push message to this channel (apps/api/src/lib/firebase.ts). */
    private fun createOrdersChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val channel =
            NotificationChannel(
                ORDERS_CHANNEL,
                getString(R.string.orders_channel),
                NotificationManager.IMPORTANCE_HIGH,
            )
        channel.description = getString(R.string.orders_channel_description)
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    /** Android's settings can switch off the whole app, or only its messages about orders. */
    private fun notificationsOn(): Boolean {
        val manager = getSystemService(NotificationManager::class.java)
        if (!manager.areNotificationsEnabled()) return false
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true
        val channel = manager.getNotificationChannel(ORDERS_CHANNEL)
        return channel?.importance != NotificationManager.IMPORTANCE_NONE
    }

    private fun askNotifications(result: MethodChannel.Result) {
        val permission = Manifest.permission.POST_NOTIFICATIONS
        if (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED
        ) {
            result.success(true)
            return
        }
        asking.add(result)
        if (asking.size == 1) requestPermissions(arrayOf(permission), NOTIFICATIONS)
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray,
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != NOTIFICATIONS) return
        // Empty when Android closed the question without an answer.
        val granted = grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED
        asking.forEach { it.success(granted) }
        asking.clear()
    }

    private companion object {
        const val NOTIFICATIONS = 4101
        const val ORDERS_CHANNEL = "orders"
    }
}
