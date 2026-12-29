import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/device/native.dart';

/// Whether the phone lets the app know where it is.
enum LocationAccess { ready, off, denied, deniedForever }

/// Location was switched off while sharing. New positions come once it's on again.
class LocationSwitchedOff implements Exception {
  const LocationSwitchedOff();
}

/// The phone's location, as far as admin mode needs it. Tests put in their own.
abstract interface class LocationSource {
  static LocationSource get to => Get.isRegistered<LocationSource>()
      ? Get.find()
      : Get.put<LocationSource>(const PhoneLocation(), permanent: true);

  /// Never asks unless [ask] is true.
  Future<LocationAccess> access({required bool ask});

  /// False when only the approximate area was allowed.
  Future<bool> isPrecise();

  /// Where the phone is now, or was in the last 5 minutes. Null when that can't be found out. Never
  /// asks for permission.
  Future<LatLng?> current();

  /// Positions while delivering. Listening starts the foreground service with its notification,
  /// which keeps the app running with the screen off; cancelling ends it. [gpsOnly] does without
  /// Google's location service, but then nothing comes any more after the location was off.
  Stream<LatLng> positions({bool gpsOnly = false});

  Future<void> askNotifications();
  Future<void> openAppSettings();
  Future<void> openLocationSettings();
}

/// geolocator. It keeps one position stream at a time, whatever its settings, so only [positions]
/// may use it: a second one would run without the foreground service.
class PhoneLocation implements LocationSource {
  const PhoneLocation();

  @override
  Future<LocationAccess> access({required bool ask}) async {
    try {
      if (!await Geolocator.isLocationServiceEnabled()) return LocationAccess.off;
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied && ask) {
        permission = await Geolocator.requestPermission();
      }
      return switch (permission) {
        LocationPermission.whileInUse || LocationPermission.always => LocationAccess.ready,
        LocationPermission.deniedForever => LocationAccess.deniedForever,
        _ => LocationAccess.denied,
      };
    } on LocationServiceDisabledException {
      return LocationAccess.off;
    } catch (_) {
      return LocationAccess.denied;
    }
  }

  @override
  Future<bool> isPrecise() async {
    try {
      return await Geolocator.getLocationAccuracy() != LocationAccuracyStatus.reduced;
    } catch (_) {
      return true;
    }
  }

  @override
  Future<LatLng?> current() async {
    if (await access(ask: false) != LocationAccess.ready) return null;
    try {
      return _point(
        await Geolocator.getCurrentPosition(
          // Google's location service would show a dialog while its "Location Accuracy" is off.
          locationSettings: AndroidSettings(
            forceLocationManager: true,
            timeLimit: const Duration(seconds: 10),
          ),
        ),
      );
    } catch (_) {
      try {
        final last = await Geolocator.getLastKnownPosition();
        if (last == null) return null;
        final age = DateTime.now().difference(last.timestamp);
        return age > const Duration(minutes: 5) ? null : _point(last);
      } catch (_) {
        return null;
      }
    }
  }

  @override
  Stream<LatLng> positions({bool gpsOnly = false}) =>
      Geolocator.getPositionStream(
            locationSettings: AndroidSettings(
              forceLocationManager: gpsOnly,
              intervalDuration: const Duration(seconds: 10),
              foregroundNotificationConfig: const ForegroundNotificationConfig(
                notificationTitle: 'Sharing location for deliveries',
                notificationText: 'Customers can follow their order. Tap to open AnkitMart.',
                notificationChannelName: 'Delivery location',
                notificationIcon: AndroidResource(name: 'ic_notification'),
                enableWakeLock: true,
                setOngoing: true,
              ),
            ),
          )
          .map(_point)
          .handleError(
            (Object _) => throw const LocationSwitchedOff(),
            test: (error) => error is LocationServiceDisabledException,
          );

  static LatLng _point(Position position) => LatLng(position.latitude, position.longitude);

  @override
  Future<void> askNotifications() => Native.askNotifications();
  @override
  Future<void> openAppSettings() => Geolocator.openAppSettings();
  @override
  Future<void> openLocationSettings() => Geolocator.openLocationSettings();
}
