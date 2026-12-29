/// Settings baked in at build time with `--dart-define-from-file=env.json` (see env.example.json).
/// Without them the app is a development build: the API and the Firebase Auth emulator on this
/// computer, reached through `adb reverse`.
abstract final class Env {
  static const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://localhost:4000');

  /// Set to true once android/app/google-services.json is there.
  static const firebase = bool.fromEnvironment('FIREBASE');

  /// The website, without a slash at the end. Admin mode opens its admin panel, so a build for the
  /// Play Store has to name it (android/app/build.gradle.kts).
  static const website = String.fromEnvironment(
    'WEBSITE_URL',
    defaultValue: 'https://ankitmart.in',
  );

  /// Names the app to OpenStreetMap's tile servers, as their usage policy asks.
  static const appId = 'com.ankitmart.app';

  /// Where the address map opens when the customer doesn't share their location.
  static const mapLat = 19.076;
  static const mapLng = 72.8777;
}
