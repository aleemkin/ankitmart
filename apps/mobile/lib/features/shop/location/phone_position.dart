import 'dart:async';

import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';

import '../../../core/theme/app_colors.dart';

/// Why the phone's position couldn't be read, with a message that can be shown as it is, and the
/// settings page that fixes it, if one does.
class PositionProblem implements Exception {
  const PositionProblem(this.message, {this.openSettings});
  final String message;
  final Future<bool> Function()? openSettings;

  PositionProblem followedBy(String advice) =>
      PositionProblem('$message $advice', openSettings: openSettings);
}

const _notFound = PositionProblem(
  "Couldn't find your location. Check that location is turned on in your phone, then try again.",
);

const _turnedOff = PositionProblem(
  'Location is turned off on your phone. Turn it on, then try again.',
  openSettings: Geolocator.openLocationSettings,
);

/// [accuracy]: how far off it can be, in metres.
typedef PhonePosition = ({double lat, double lng, double accuracy});

PhonePosition _read(Position at) => (lat: at.latitude, lng: at.longitude, accuracy: at.accuracy);

/// Where the phone is now, asking for permission when needed. [precise] is for the pin on a door;
/// finding the area can use a position from a minute ago. Throws only [PositionProblem].
Future<PhonePosition> phonePosition({bool precise = false}) async {
  try {
    if (!await Geolocator.isLocationServiceEnabled()) throw _turnedOff;
    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
    if (permission == LocationPermission.deniedForever) {
      throw const PositionProblem(
        "Location access is off. Turn it on for AnkitMart in your phone's settings.",
        openSettings: Geolocator.openAppSettings,
      );
    }
    if (permission == LocationPermission.denied) {
      throw const PositionProblem('Location access is off. Allow it to use your location.');
    }
    if (precise) {
      await _needPrecise();
    } else {
      final last = await Geolocator.getLastKnownPosition();
      if (last != null && DateTime.now().difference(last.timestamp).inSeconds.abs() < 60) {
        return _read(last);
      }
    }
    return _read(await _current(precise ? LocationAccuracy.best : LocationAccuracy.medium));
  } on PositionProblem {
    rethrow;
  } catch (_) {
    throw _notFound; // no signal in time, or the phone refused
  }
}

/// An approximate position can be 2 km off, which is no use for a door. Android can offer the change
/// to a precise one, so it's asked once before giving up.
Future<void> _needPrecise() async {
  Future<bool> reduced() async =>
      await Geolocator.getLocationAccuracy() == LocationAccuracyStatus.reduced;
  if (!await reduced()) return;
  await Geolocator.requestPermission();
  if (!await reduced()) return;
  throw const PositionProblem(
    "AnkitMart can only see roughly where you are. Allow precise location in your phone's "
    'settings, then try again.',
    openSettings: Geolocator.openAppSettings,
  );
}

/// Google may first ask to turn on Location Accuracy. After a "No thanks", or no answer in time,
/// the phone's own GPS can still tell; it needs longer.
Future<Position> _current(LocationAccuracy accuracy) async {
  try {
    return await Geolocator.getCurrentPosition(
      locationSettings: AndroidSettings(accuracy: accuracy, timeLimit: const Duration(seconds: 15)),
    );
  } on Exception catch (error) {
    if (error is! LocationServiceDisabledException && error is! TimeoutException) rethrow;
    if (!await Geolocator.isLocationServiceEnabled()) throw _turnedOff;
    return Geolocator.getCurrentPosition(
      locationSettings: AndroidSettings(
        // Always the best: for anything less, Android leaves the GPS off.
        accuracy: LocationAccuracy.best,
        forceLocationManager: true,
        timeLimit: const Duration(seconds: 30),
      ),
    );
  }
}

/// Shows a [PositionProblem], with a button to the settings that fix it.
class PositionProblemText extends StatelessWidget {
  const PositionProblemText(this.problem, {super.key});
  final PositionProblem problem;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          problem.message,
          style: TextStyle(color: context.colors.danger, fontWeight: FontWeight.w600, height: 1.35),
        ),
        if (problem.openSettings case final open?)
          TextButton.icon(
            onPressed: open,
            style: TextButton.styleFrom(
              minimumSize: const Size(44, 44),
              padding: const EdgeInsets.only(right: 8),
            ),
            icon: const Icon(Icons.settings_outlined, size: 18),
            label: const Text('Open settings'),
          ),
      ],
    ),
  );
}
