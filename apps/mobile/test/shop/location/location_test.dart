import 'dart:async';

import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/core/api/resource.dart';
import 'package:ankitmart/features/shop/home/home_page.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:ankitmart/features/shop/location/location_sheet.dart';
import 'package:ankitmart/features/shop/location/phone_position.dart';
import 'package:ankitmart/go.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart';

import '../../fakes/account.dart';
import '../../helpers.dart';

const _saved = {'location': '{"pincode":"400001","area":"Fort"}'};

void main() {
  group('a chosen area', () {
    testWidgets('the shop stopped serving is forgotten, and the customer told', (tester) async {
      final fakes = await startTest(prefs: _saved);
      await pumpPage(tester, const Scaffold());
      serveAreas(fakes.shop, serviceable: false);
      expect(DeliveryLocation.to.pincode, '400001');
      AppResume.to.count.value++;
      await settle(tester);
      expect(DeliveryLocation.to.area.value, isNull);
      expect(find.textContaining("We're not delivering to 400001 right now"), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
    });

    testWidgets('is kept when the API is down, or still serves it', (tester) async {
      final fakes = await startTest(prefs: _saved);
      await pumpPage(tester, const Scaffold());
      fakes.shop.onGet('/pincodes/check/400001', (s) => s.reply(503, 'down'));
      AppResume.to.count.value++;
      await settle(tester);
      expect(DeliveryLocation.to.pincode, '400001');
      serveAreas(fakes.shop);
      AppResume.to.count.value++;
      await settle(tester);
      expect(DeliveryLocation.to.pincode, '400001');
    });

    test('that is damaged on the phone is ignored', () async {
      await startTest(prefs: {'location': '{"pincode":"12","area":"Fort"}'});
      expect(DeliveryLocation.to.area.value, isNull);
    });
  });

  testWidgets('detecting picks the nearest area, says so, and closes the sheet', (tester) async {
    final fakes = await startTest();
    FakeGeolocator();
    serveAreas(
      fakes.shop,
      areas: [
        {
          'code': '400050',
          'area': 'Bandra',
          'pin': {'lat': 18.96, 'lng': 72.84},
        },
        fort,
      ],
    );
    await pumpPage(tester, const Scaffold());
    unawaited(Go.location(reason: 'Set your location to add items'));
    await settle(tester);
    expect(find.text('Set your location to add items'), findsOneWidget);
    await tapText(tester, 'Detect my location');
    expect(DeliveryLocation.to.area.value, (pincode: '400001', area: 'Fort'));
    expect(find.textContaining('Nearest area we deliver to: Fort, 400001'), findsOneWidget);
    expect(find.byType(LocationSheet), findsNothing);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets("detecting never says an area isn't served when it can't tell", (tester) async {
    final fakes = await startTest();
    FakeGeolocator();
    fakes.shop.onGet('/pincodes', (s) => s.reply(404, refusal('NOT_FOUND', 'Down')));
    await pumpPage(tester, const LocationSheet(welcome: true));
    await settle(tester);
    expect(find.textContaining("Couldn't load our areas"), findsOneWidget);
    await tapText(tester, 'Detect my location');
    expect(find.textContaining("Couldn't load the areas we deliver to"), findsOneWidget);
    // Loaded this time, but the area has no pin on the map.
    serveAreas(
      fakes.shop,
      areas: [
        {'code': '400001', 'area': 'Fort', 'pin': null},
      ],
    );
    await tapText(tester, 'Detect my location');
    expect(find.textContaining("We couldn't match your location to an area"), findsOneWidget);
    expect(DeliveryLocation.to.area.value, isNull);
  });

  testWidgets('an area more than 6 km away is no match', (tester) async {
    final fakes = await startTest();
    FakeGeolocator(lat: 19.1);
    serveAreas(fakes.shop);
    await pumpPage(tester, const LocationSheet(welcome: true));
    await settle(tester);
    await tapText(tester, 'Detect my location');
    expect(find.textContaining("We couldn't match your location"), findsOneWidget);
  });

  testWidgets('location refused for good leads to the settings', (tester) async {
    final fakes = await startTest();
    final phone = FakeGeolocator(permission: LocationPermission.deniedForever);
    serveAreas(fakes.shop);
    await pumpPage(tester, const LocationSheet(welcome: true));
    await settle(tester);
    await tapText(tester, 'Detect my location');
    expect(find.textContaining('Location access is off'), findsOneWidget);
    await tapText(tester, 'Open settings');
    expect(phone.settingsOpened, 1);
  });

  test('a pin needs the precise position: asked for once, then the settings', () async {
    final phone = FakeGeolocator(reduced: true);
    final problem = isA<PositionProblem>()
        .having((p) => p.message, 'message', contains('Allow precise location'))
        .having((p) => p.openSettings, 'openSettings', isNotNull);
    await expectLater(phonePosition(precise: true), throwsA(problem));
    expect(phone.asked, 1);
    // Finding the area doesn't need it.
    expect((await phonePosition()).lat, 18.94);
    expect(phone.asked, 1);

    final willing = FakeGeolocator(reduced: true, canBePrecise: true);
    expect((await phonePosition(precise: true)).lat, 18.94);
    expect(willing.asked, 1);
  });

  test('without Location Accuracy the GPS is used', () async {
    FakeGeolocator(declinesAccuracy: true);
    expect((await phonePosition()).lat, 18.94);
    expect((await phonePosition(precise: true)).lat, 18.94);
  });

  testWidgets('the shop asks for a location over the home page, and only while shopping', (
    tester,
  ) async {
    final fakes = await startTest();
    serveAreas(fakes.shop);
    ShopShell.tab.value = ShopTab.home;
    await pumpPage(tester, const ShopShell());
    await settle(tester);
    expect(find.byType(HomePage), findsOneWidget);
    expect(find.byType(LocationSheet), findsOneWidget);
    expect(find.byTooltip('Close'), findsNothing);
    // The dimmed shop can't be used, but the other tabs can.
    await tester.tapAt(const Offset(200, 60));
    await settle(tester);
    expect(find.byType(LocationSheet), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey(ShopTab.account)));
    await settle(tester);
    expect(find.byType(LocationSheet), findsNothing);
    await tester.tap(find.byKey(const ValueKey(ShopTab.home)));
    await settle(tester);
    await tapText(tester, 'Fort');
    expect(DeliveryLocation.to.pincode, '400001');
    expect(find.byType(LocationSheet), findsNothing);
    await tester.pump(const Duration(seconds: 5));
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('changing it opens a sheet that can be closed', (tester) async {
    final fakes = await startTest(prefs: _saved);
    serveAreas(fakes.shop);
    await pumpPage(tester, const Scaffold(body: Text('page')));
    unawaited(Go.location());
    await settle(tester);
    expect(find.text('Where should we deliver?'), findsOneWidget);
    await tester.tap(find.byTooltip('Close'));
    await settle(tester);
    expect(find.byType(LocationSheet), findsNothing);
    expect(find.text('page'), findsOneWidget);
    expect(DeliveryLocation.to.pincode, '400001');
  });

  testWidgets('a pincode typed with a space can be checked', (tester) async {
    final fakes = await startTest();
    serveAreas(
      fakes.shop,
      areas: [
        {'code': '400050', 'area': 'Bandra', 'pin': null},
      ],
      serviceable: false,
    );
    await pumpPage(tester, const LocationSheet(welcome: true));
    await settle(tester);
    await tester.enterText(find.byType(TextField), '400 001');
    await tester.pump();
    await tapText(tester, 'Check pincode 400001');
    expect(find.text("We don't deliver to 400001 yet"), findsOneWidget);
    // The areas are back below it, and typing again takes the message away.
    expect(find.text('Bandra'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'Ban');
    await tester.pump();
    expect(find.text("We don't deliver to 400001 yet"), findsNothing);
  });

  testWidgets('with every area switched off, the page says so', (tester) async {
    final fakes = await startTest();
    serveAreas(fakes.shop, areas: []);
    await pumpPage(tester, const LocationSheet(welcome: true));
    await settle(tester);
    expect(find.textContaining("We're not delivering anywhere right now"), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);
  });

  testWidgets('a saved address can be chosen', (tester) async {
    final fakes = await startTest(loggedIn: true);
    serveAreas(fakes.shop);
    fakes.shop.onGet(
      '/addresses',
      (s) => s.reply(200, {
        'items': [addressJson()],
      }),
    );
    await pumpPage(tester, const Scaffold());
    unawaited(Go.location());
    await settle(tester);
    await tapText(tester, 'Home');
    expect(DeliveryLocation.to.pincode, '400001');
    await tester.pump(const Duration(seconds: 5));
  });
}
