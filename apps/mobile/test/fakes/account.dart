import 'dart:async';

import 'package:ankitmart/features/shop/auth/phone_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';

import '../helpers.dart';

/// The phone's location service. Set [permission] or [serviceOn] to make it refuse.
class FakeGeolocator extends GeolocatorPlatform {
  FakeGeolocator({
    this.lat = 18.94,
    this.lng = 72.83,
    this.permission = LocationPermission.whileInUse,
    this.serviceOn = true,
    this.reduced = false,
    this.canBePrecise = false,
    this.declinesAccuracy = false,
    this.accuracy = 5,
  }) {
    GeolocatorPlatform.instance = this;
  }

  final double lat, lng;
  final LocationPermission permission;
  final bool serviceOn;

  /// Only the approximate position is allowed; asking again changes that if [canBePrecise].
  bool reduced;
  final bool canBePrecise;

  /// The customer says no to Google's "Turn on Location Accuracy".
  final bool declinesAccuracy;

  /// How far off the position can be, in metres.
  double accuracy;
  int asked = 0;
  int settingsOpened = 0;

  @override
  Future<bool> isLocationServiceEnabled() async => serviceOn;
  @override
  Future<LocationPermission> checkPermission() async => permission;
  @override
  Future<LocationPermission> requestPermission() async {
    asked++;
    if (canBePrecise) reduced = false;
    return permission;
  }

  @override
  Future<LocationAccuracyStatus> getLocationAccuracy() async =>
      reduced ? LocationAccuracyStatus.reduced : LocationAccuracyStatus.precise;
  @override
  Future<Position?> getLastKnownPosition({bool forceLocationManager = false}) async => null;
  @override
  Future<bool> openAppSettings() async => ++settingsOpened > 0;
  @override
  Future<Position> getCurrentPosition({LocationSettings? locationSettings}) async {
    final byGps = locationSettings is AndroidSettings && locationSettings.forceLocationManager;
    if (declinesAccuracy && !byGps) throw const LocationServiceDisabledException();
    // Android leaves the GPS off for anything less than the best.
    if (byGps && locationSettings.accuracy != LocationAccuracy.best) throw TimeoutException('GPS');
    return Position(
      latitude: lat,
      longitude: lng,
      timestamp: DateTime.now(),
      accuracy: accuracy,
      altitude: 0,
      altitudeAccuracy: 0,
      heading: 0,
      headingAccuracy: 0,
      speed: 0,
      speedAccuracy: 0,
    );
  }
}

/// Firebase phone login: the right code is 123456.
class FakePhoneAuth extends PhoneAuth {
  FakePhoneAuth({this.ready = true, this.instant = false});

  @override
  final bool ready;

  /// Android proves the number without a code.
  final bool instant;
  final phones = <String>[];
  final confirmed = <String>[];
  late void Function(PhoneProof proof) verified;

  @override
  Future<SentCode?> sendCode(
    String phone, {
    int? resendToken,
    required void Function(PhoneProof proof) onVerified,
  }) async {
    phones.add(phone);
    verified = onVerified;
    if (!instant) return (verificationId: 'v', resendToken: 1);
    onVerified(() async => 'automatic');
    return null;
  }

  @override
  Future<String> confirm(SentCode sent, String code) async {
    confirmed.add(code);
    if (code == '123456') return 'proof';
    throw const OtpProblem('That code is wrong. Please check the SMS and try again.');
  }
}

const fort = {
  'code': '400001',
  'area': 'Fort',
  'pin': {'lat': 18.9322, 'lng': 72.8347},
};

Map<String, dynamic> addressJson({
  String id = 'd00000000000000000000001',
  String label = 'Home',
  bool isDefault = true,
}) => {
  'id': id,
  'label': label,
  'name': 'Asha Rao',
  'phone': '+919876543210',
  'line1': '12 Church Street',
  'landmark': 'Near the temple',
  'pincode': '400001',
  'location': {'lat': 18.94, 'lng': 72.82},
  'isDefault': isDefault,
};

Map<String, dynamic> refusal(String code, String message, [List<Map<String, String>>? issues]) => {
  'error': {'code': code, 'message': message, 'issues': ?issues},
};

/// Answers for the areas, and for whether 400001 is served.
void serveAreas(DioAdapter shop, {List<Object> areas = const [fort], bool serviceable = true}) {
  shop
    ..onGet('/pincodes', (s) => s.reply(200, {'items': areas}))
    ..onGet(
      '/pincodes/check/400001',
      (s) => s.reply(200, {
        'code': '400001',
        'serviceable': serviceable,
        if (serviceable) 'area': 'Fort',
      }),
    );
}

/// Opens [page] above an empty first page. The list gets what it was closed with.
Future<List<Object?>> openPage(WidgetTester tester, Widget page) async {
  final results = <Object?>[];
  await pumpPage(tester, const Scaffold(body: Text('First page')));
  Get.to<Object?>(() => page)!.then(results.add).ignore();
  await settle(tester);
  return results;
}

/// Lets requests and page changes finish. pumpAndSettle would wait forever for animations.
Future<void> settle(WidgetTester tester) async {
  for (var i = 0; i < 8; i++) {
    await tester.pump(const Duration(milliseconds: 150));
  }
}

Future<void> tapText(WidgetTester tester, String text) async {
  await tester.pump(const Duration(milliseconds: 300)); // errors that fade out move the buttons
  await tester.ensureVisible(find.text(text).last);
  // A page that is still scrolling to the text cursor ignores taps.
  await tester.pump(const Duration(milliseconds: 300));
  await tester.tap(find.text(text).last);
  await settle(tester);
}

/// The text field with this name above it.
Finder field(String label) => find.descendant(
  of: find.ancestor(of: find.textContaining(label), matching: find.byType(Column)).first,
  matching: find.byType(TextField),
);
