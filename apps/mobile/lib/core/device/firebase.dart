import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:flutter/foundation.dart';

import '../env.dart';

/// Starts Firebase. With [Env.firebase] it reads the project from google-services.json. Without it,
/// phone login uses the Auth emulator on this computer (`pnpm emulators`), and there are no push
/// notifications or crash reports. A failure never stops the app: people can still shop.
Future<void> startFirebase() async {
  try {
    if (!Env.firebase) {
      await Firebase.initializeApp(
        options: const FirebaseOptions(
          apiKey: 'demo',
          appId: '1:1:android:1',
          messagingSenderId: '1',
          projectId: 'demo-ankitmart',
        ),
      );
      await FirebaseAuth.instance.useAuthEmulator('localhost', 9099, automaticHostMapping: false);
      await FirebaseAuth.instance.setSettings(appVerificationDisabledForTesting: true);
      return;
    }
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
