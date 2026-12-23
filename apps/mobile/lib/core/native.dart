import 'package:flutter/services.dart';

/// The few Android things no plugin of the app does. The other side is MainActivity.kt.
abstract final class Native {
  static const channel = MethodChannel('ankitmart/app');

  /// Asks for notifications (Android 13 and later; older ones always allow them). Android shows
  /// its question at most twice, and after that answers no by itself. True when they're allowed.
  static Future<bool> askNotifications() => _call('askNotifications');

  /// Leaves the app open behind the home screen, as the Home button does.
  static Future<bool> moveToBack() => _call('moveToBack');

  /// Changes the app's icon on the home screen. A change closes the app: see LauncherIcon.
  static Future<bool> showIcon(String look) => _call('showIcon', look);

  /// Sets the splash screen for the next start. Only from Android 12.
  static Future<bool> showSplash(String look) => _call('showSplash', look);

  static Future<bool> _call(String method, [Object? argument]) async {
    try {
      return await channel.invokeMethod<bool>(method, argument) ?? false;
    } on PlatformException {
      return false;
    } on MissingPluginException {
      return false;
    }
  }
}
