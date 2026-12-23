import 'package:ankitmart_api/ankitmart_api.dart';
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

/// Where the phone is now, asking for permission when needed. [precise] is for the pin on a door;
/// finding the area can use a position from a minute ago. Throws only [PositionProblem].
Future<LatLng> phonePosition({bool precise = false}) async {
  try {
    if (!await Geolocator.isLocationServiceEnabled()) {
      throw const PositionProblem(
        'Location is turned off on your phone. Turn it on, then try again.',
        openSettings: Geolocator.openLocationSettings,
      );
    }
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
    if (!precise) {
      final last = await Geolocator.getLastKnownPosition();
      if (last != null && DateTime.now().difference(last.timestamp).inSeconds.abs() < 60) {
        return LatLng(lat: last.latitude, lng: last.longitude);
      }
    }
    final here = await Geolocator.getCurrentPosition(
      locationSettings: AndroidSettings(
        accuracy: precise ? LocationAccuracy.best : LocationAccuracy.medium,
        timeLimit: const Duration(seconds: 15),
      ),
    );
    return LatLng(lat: here.latitude, lng: here.longitude);
  } on PositionProblem {
    rethrow;
  } catch (_) {
    throw _notFound; // no signal in time, or the phone refused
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
