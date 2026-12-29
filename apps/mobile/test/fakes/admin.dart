import 'dart:async';
import 'dart:convert';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/device/native.dart';
import 'package:ankitmart/features/admin/tracking/location_source.dart';
import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:latlong2/latlong.dart';

import '../helpers.dart';

/// Whether Android shows the app's notifications in this test.
bool notificationsOn = true;

/// Starts the app with the admin logged in, a phone whose location the test decides, and an API
/// that answers with [FakeServer.answer].
Future<({FakeServer server, FakeLocation location})> startAdmin({
  Map<String, Object> prefs = const {},
}) async {
  await startTest(prefs: prefs);
  notificationsOn = true;
  // The app's own letters: the test ones are as wide as they are high, so nothing would fit.
  await (FontLoader(
    'PlusJakartaSans',
  )..addFont(rootBundle.load('assets/fonts/PlusJakartaSans.ttf'))).load();
  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
    Native.channel,
    (call) async => call.method != 'notificationsOn' || notificationsOn,
  );
  final server = FakeServer();
  final location = FakeLocation();
  adminApi.dio.httpClientAdapter = server;
  Get.put<LocationSource>(location);
  await adminApi.session.signIn(accessToken: 'token', refreshToken: 'refresh');
  return (server: server, location: location);
}

typedef Answer = ({int status, Object? body});

/// The admin API: keeps what was asked, and can keep a request waiting.
class FakeServer implements HttpClientAdapter {
  final requests = <({String method, String path, Object? body, Map<String, dynamic> query})>[];
  FutureOr<Answer> Function(RequestOptions request) answer = (_) => (status: 200, body: {});
  int open = 0, mostOpen = 0;

  List<Object?> sent(String method, String path) => [
    for (final request in requests)
      if (request.method == method && request.path == path) request.body,
  ];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final data = options.data;
    requests.add((
      method: options.method,
      path: options.path,
      body: data is String ? jsonDecode(data) : data,
      query: options.queryParameters,
    ));
    open++;
    mostOpen = mostOpen < open ? open : mostOpen;
    try {
      final (:status, :body) = await answer(options);
      return ResponseBody.fromString(
        jsonEncode(body),
        status,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );
    } finally {
      open--;
    }
  }

  @override
  void close({bool force = false}) {}
}

Answer refusal(int status, String code, [String message = 'No']) => (
  status: status,
  body: {
    'error': {'code': code, 'message': message},
  },
);

/// No connection, as dio reports it.
Never offline(RequestOptions request) =>
    throw DioException.connectionError(requestOptions: request, reason: 'offline');

class FakeLocation implements LocationSource {
  LocationAccess allowed = LocationAccess.ready;
  LatLng? at;
  bool precise = true;

  /// Set to let the position take its time.
  Future<LatLng?>? finding;
  int listeners = 0;
  int opened = 0;

  /// What each start of the positions asked for.
  final gpsOnly = <bool>[];
  StreamController<LatLng>? _stream;

  void moveTo(double lat, double lng) => _stream!.add(LatLng(lat, lng));
  void switchOff() => _stream!.addError(const LocationSwitchedOff());
  Future<void> die() => _stream!.close();

  @override
  Future<LocationAccess> access({required bool ask}) => SynchronousFuture(allowed);
  @override
  Future<bool> isPrecise() async => precise;
  @override
  Future<LatLng?> current() async => finding ?? at;
  @override
  Stream<LatLng> positions({bool gpsOnly = false}) {
    this.gpsOnly.add(gpsOnly);
    return (_stream = StreamController<LatLng>(
      onListen: () => listeners++,
      onCancel: () {
        listeners--;
      },
    )).stream;
  }

  @override
  Future<void> askNotifications() async {}
  @override
  Future<void> openAppSettings() async => opened++;
  @override
  Future<void> openLocationSettings() async => opened++;
}

/// An order as the admin API sends it. By default a pay-on-delivery one for ₹350, due today.
Map<String, dynamic> orderJson({
  String id = 'o1',
  String no = 'AM-7K3F9Q',
  String status = 'placed',
  String name = 'Asha Rao',
  (double, double)? pin = (19.0, 72.8),
  bool express = false,
  String? date,
  Map<String, dynamic> payment = const {'method': 'cod', 'status': 'pending'},
  List<Map<String, dynamic>>? history,
  String? cancelReason,
  String? customerId = 'c1',
  bool blocked = false,
}) {
  final now = DateTime.now().toUtc();
  final today = now.add(const Duration(hours: 5, minutes: 30)).toIso8601String().substring(0, 10);
  return {
    'id': id,
    'orderNo': no,
    'status': status,
    'items': [
      {
        'productId': 'p1',
        'variantId': 'v1',
        'name': 'Basmati Rice',
        'variantLabel': '1 kg',
        'image': null,
        'price': 11000,
        'mrp': 12000,
        'qty': 3,
      },
    ],
    'address': {
      'name': name,
      'phone': '+919876543210',
      'line1': '12 Church Street',
      'landmark': 'near the park',
      'pincode': '400001',
      'location': pin == null ? null : {'lat': pin.$1, 'lng': pin.$2},
    },
    'delivery': express
        ? {'type': 'express'}
        : {
            'type': 'slot',
            'slot': {'date': date ?? today, 'label': '5–7 PM', 'startTime': '17:00'},
          },
    'amounts': {'subtotal': 33000, 'deliveryFee': 2000, 'expressFee': 0, 'total': 35000},
    'payment': payment,
    'statusHistory':
        history ??
        [
          {'status': 'placed', 'at': now.toIso8601String(), 'by': 'customer'},
        ],
    'cancelReason': ?cancelReason,
    'canCancel': true,
    'createdAt': now.toIso8601String(),
    'customer': {
      'id': customerId,
      'name': 'Asha Rao',
      'phone': '+919876543210',
      'isBlocked': blocked,
    },
  };
}

AdminOrder anOrder({
  String id = 'o1',
  String status = 'placed',
  (double, double)? pin = (19.0, 72.8),
  bool express = false,
  String? date,
  Map<String, dynamic> payment = const {'method': 'cod', 'status': 'pending'},
  String? customerId = 'c1',
  bool blocked = false,
}) => AdminOrder.fromJson(
  orderJson(
    id: id,
    status: status,
    pin: pin,
    express: express,
    date: date,
    payment: payment,
    customerId: customerId,
    blocked: blocked,
  ),
);
