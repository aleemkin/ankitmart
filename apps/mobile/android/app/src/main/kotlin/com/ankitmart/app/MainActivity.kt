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

/** The app's one screen, and the few Android things no plugin does (lib/core/native.dart). */
class MainActivity : FlutterActivity() {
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
                    "showIcon" ->
                        result.success(LauncherIcon.show(this, call.arguments as String))
                    "moveToBack" -> result.success(moveTaskToBack(true))
                    else -> result.notImplemented()
                }
            }
    }

    /** The API sends every push message to this channel (apps/api/src/lib/firebase.ts). */
    private fun createOrdersChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val channel =
            NotificationChannel(
                "orders",
                getString(R.string.orders_channel),
                NotificationManager.IMPORTANCE_HIGH,
            )
        channel.description = getString(R.string.orders_channel_description)
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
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
    }
}
