package com.ankitmart.app

import android.app.Activity
import android.content.ComponentName
import android.content.pm.PackageManager
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED
import android.content.pm.PackageManager.DONT_KILL_APP
import android.os.Build

/**
 * The app's icon on the home screen. Each look has its own entry (an activity-alias) in the
 * manifest, and the one that's switched on is the one the phone shows.
 *
 * This closes the app, so it must only be called when the customer has left it
 * (lib/features/shop/layout/launcher_icon.dart). Android would close it anyway, because the entry it was opened with
 * is switched off. With DONT_KILL_APP it does so 10 seconds later, when the customer may be back in
 * the app, and until then the home screen shows an old icon that no longer opens anything.
 */
object LauncherIcon {
    private const val PREFIX = "com.ankitmart.app.Icon_"
    private const val FIRST = "classic"

    /** No flags: the change is made known at once, and the app is closed. */
    private const val CLOSE_APP = 0

    /** Shows the icon of [look]. False when there is none for it. */
    fun show(activity: Activity, look: String): Boolean {
        val packages = activity.packageManager
        val flags = PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS
        val icons =
            packages.getPackageInfo(activity.packageName, flags).activities.orEmpty()
                .map { it.name }
                .filter { it.startsWith(PREFIX) }
        if (PREFIX + look !in icons) return false

        fun component(name: String) = ComponentName(activity, name)
        fun isOn(name: String) =
            when (packages.getComponentEnabledSetting(component(name))) {
                COMPONENT_ENABLED_STATE_DEFAULT -> name == PREFIX + FIRST
                else -> packages.getComponentEnabledSetting(component(name)) ==
                    COMPONENT_ENABLED_STATE_ENABLED
            }

        // The new one goes on before the old one goes off, so there's always an icon.
        val changes =
            icons.sortedByDescending { it == PREFIX + look }
                .filter { isOn(it) != (it == PREFIX + look) }
                .map {
                    component(it) to
                        if (it == PREFIX + look) COMPONENT_ENABLED_STATE_ENABLED
                        else COMPONENT_ENABLED_STATE_DISABLED
                }
        if (changes.isEmpty()) return true
        activity.finishAndRemoveTask()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            packages.setComponentEnabledSettings(
                changes.map { (icon, state) ->
                    PackageManager.ComponentEnabledSetting(icon, state, CLOSE_APP)
                },
            )
        } else {
            // Closes the app at the last change only, so that none is left out.
            changes.forEachIndexed { i, (icon, state) ->
                val last = i == changes.lastIndex
                packages.setComponentEnabledSetting(icon, state, if (last) CLOSE_APP else DONT_KILL_APP)
            }
        }
        return true
    }
}
