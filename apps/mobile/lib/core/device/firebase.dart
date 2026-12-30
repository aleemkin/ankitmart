import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:flutter/foundation.dart';

import '../env.dart';

/// Starts Firebase, with the project from google-services.json. Without [Env.firebase] there's no
/// phone login, no push notifications and no crash reports. A failure never stops the app: people
/// can still shop.
Future<void> startFirebase() async {
  if (!Env.firebase) return;
  try {
    await Firebase.initializeApp();
    final crashlytics = FirebaseCrashlytics.instance;
    await crashlytics.setCrashlyticsCollectionEnabled(!kDebugMode);
    FlutterError.onError = crashlytics.recordFlutterFatalError;
    PlatformDispatcher.instance.onError = (error, stack) {
      crashlytics.recordError(error, stack, fatal: true);
      return true;
    };
  } catch (error) {
    debugPrint('Firebase did not start: $error');
  }
}
