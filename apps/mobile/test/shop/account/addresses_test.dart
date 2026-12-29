import 'dart:convert';
import 'dart:ui' as ui;

import 'package:ankitmart/features/shop/account/addresses/address_form_page.dart';
import 'package:ankitmart/features/shop/account/addresses/address_map.dart';
import 'package:ankitmart/features/shop/account/addresses/addresses_page.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/account.dart';
import '../../helpers.dart';

const _chosen = {'location': '{"pincode":"400001","area":"Fort"}'};
const _id = 'd00000000000000000000001';

String _body({
  Object? landmark = '',
  String label = 'Home',
  Object location = const {'lat': 18.94, 'lng': 72.82},
}) => jsonEncode({
  'label': label,
  'name': 'Asha Rao',
  'phone': '+919876543210',
  'line1': '12 Church Street',
  'landmark': ?landmark,
  'pincode': '400001',
  'location': location,
  'isDefault': true,
});

/// The form for a first address, with the delivery location already chosen.
Future<(Fakes, List<Object?>)> _openNew(WidgetTester tester) async {
  final fakes = await startTest(prefs: _chosen, loggedIn: true);
  serveAreas(fakes.shop);
  fakes.shop.onGet('/addresses', (s) => s.reply(200, {'items': <Object>[]}));
  return (fakes, await openPage(tester, const AddressFormPage()));
}

/// Map pictures without internet. They fail while [fails] is set.
class _Tiles extends TileProvider {
  static bool fails = false;
  static late ui.Image picture;

  @override
  ImageProvider getImage(TileCoordinates coordinates, TileLayer options) => _Picture();
}

class _Picture extends ImageProvider<_Picture> {
  @override
  Future<_Picture> obtainKey(ImageConfiguration configuration) => SynchronousFuture(this);

  @override
  ImageStreamCompleter loadImage(_Picture key, ImageDecoderCallback decode) =>
      OneFrameImageStreamCompleter(
        _Tiles.fails
            ? Future.error('no internet')
            : SynchronousFuture(ImageInfo(image: _Tiles.picture.clone())),
      );
}

void main() {
  setUpAll(() async {
    _Tiles.picture = await createTestImage(width: 1, height: 1);
    AddressMap.tiles = _Tiles.new;
  });
  setUp(() => _Tiles.fails = false);

  Future<void> swipeMap(WidgetTester tester) async {
    await tester.ensureVisible(find.byType(FlutterMap));
    await tester.pump();
    // The message that the map didn't load may lie over it.
    await tester.drag(find.byType(FlutterMap), const Offset(0, -80), warnIfMissed: false);
    await settle(tester);
  }

  double scrolled(WidgetTester tester) => tester
      .state<ScrollableState>(
        find
            .descendant(of: find.byType(SingleChildScrollView), matching: find.byType(Scrollable))
            .first,
      )
      .position
      .pixels;

  testWidgets('a new address needs its pin placed, and closes with its id', (tester) async {
    FakeGeolocator();
    final (fakes, results) = await _openNew(tester);
    final map = tester.widget<FlutterMap>(find.byType(FlutterMap));
    expect(map.options.initialCenter.latitude, 18.9322); // the chosen area
    await tester.enterText(field('House / flat'), ' 12 Church Street ');
    await tapText(tester, 'Save address');
    expect(find.textContaining('Move the map so the pin is on your door'), findsOneWidget);

    fakes.shop.onPost(
      '/addresses',
      (s) => s.reply(201, addressJson()),
      data: _body(location: {'lat': 18.94, 'lng': 72.83}),
    );
    await tapText(tester, 'Use my current location');
    expect(find.textContaining('Move the map so the pin'), findsNothing);
    await tapText(tester, 'Save address');
    expect(results, [_id]);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets("moving the map places the pin; zooming on the spot doesn't", (tester) async {
    await _openNew(tester);
    final map = tester.widget<FlutterMap>(find.byType(FlutterMap)).mapController!;
    map.move(map.camera.center, 18);
    await tapText(tester, 'Save address');
    expect(find.textContaining('Move the map so the pin'), findsOneWidget);
    await tapText(tester, 'Set the pin on the map');
    await swipeMap(tester);
    expect(find.textContaining('Move the map so the pin'), findsNothing);
  });

  testWidgets('scrolling over the map never moves the pin, until it is unlocked', (tester) async {
    final fakes = await startTest(loggedIn: true);
    serveAreas(fakes.shop);
    fakes.shop
      ..onGet(
        '/addresses',
        (s) => s.reply(200, {
          'items': [addressJson()],
        }),
      )
      ..onPatch(
        '/addresses/$_id',
        (s) => s.reply(200, addressJson()),
        // The pin of the saved address.
        data: _body(landmark: 'Behind the temple'),
      );
    final results = await openPage(tester, const AddressFormPage(id: _id));
    final map = tester.widget<FlutterMap>(find.byType(FlutterMap)).mapController!;
    final before = map.camera.center;
    await swipeMap(tester);
    expect(scrolled(tester), greaterThan(0));
    expect(map.camera.center, before);
    final middle = tester.getCenter(find.byType(FlutterMap));
    await tester.tapAt(middle);
    await tester.pump(const Duration(milliseconds: 100));
    await tester.tapAt(middle);
    await settle(tester);
    expect(map.camera.center, before);
    expect(map.camera.zoom, 17);

    await tester.enterText(field('Landmark'), 'Behind the temple');
    await tapText(tester, 'Save address');
    expect(results, [_id]);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('once unlocked, pinching zooms around the pin', (tester) async {
    await _openNew(tester);
    await tapText(tester, 'Set the pin on the map');
    expect(find.text('Set the pin on the map'), findsNothing);
    final map = tester.widget<FlutterMap>(find.byType(FlutterMap)).mapController!;
    final before = map.camera.center;
    await tester.ensureVisible(find.byType(FlutterMap));
    await tester.pump();
    final corner = tester.getTopLeft(find.byType(FlutterMap)) + const Offset(60, 60);
    final one = await tester.startGesture(corner);
    final two = await tester.startGesture(corner + const Offset(30, 0), pointer: 7);
    for (var i = 0; i < 6; i++) {
      await two.moveBy(const Offset(15, 0));
      await tester.pump();
    }
    await one.up();
    await two.up();
    await settle(tester);
    expect(map.camera.zoom, greaterThan(17));
    expect(map.camera.center, before);
  });

  const lockedHint = 'Tap the button on the map, then move the map until the pin is on your door.';
  const unlockedHint = 'Move the map until the pin is on your door.';
  const rough = 'We can only see roughly where you are.';

  testWidgets('after the current location the map is locked, so scrolling keeps the pin', (
    tester,
  ) async {
    FakeGeolocator();
    final (fakes, results) = await _openNew(tester);
    final map = tester.widget<FlutterMap>(find.byType(FlutterMap)).mapController!;
    fakes.shop.onPost(
      '/addresses',
      (s) => s.reply(201, addressJson()),
      data: _body(location: {'lat': 18.94, 'lng': 72.83}),
    );
    // Locked again too when it was unlocked before.
    await tapText(tester, 'Set the pin on the map');
    await tapText(tester, 'Use my current location');
    expect(find.text('Move the pin'), findsOneWidget);
    expect(find.text('Set the pin on the map'), findsNothing);
    final here = map.camera.center;
    expect((here.latitude, here.longitude), (18.94, 72.83));
    await swipeMap(tester);
    expect(map.camera.center, here);
    await tester.enterText(field('House / flat'), '12 Church Street');
    await tapText(tester, 'Save address');
    expect(results, [_id]);

    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('a rough position only moves the map: the pin still has to be placed', (
    tester,
  ) async {
    FakeGeolocator(accuracy: 3000);
    final (_, results) = await _openNew(tester);
    final map = tester.widget<FlutterMap>(find.byType(FlutterMap)).mapController!;
    // A pin placed before doesn't count any more either: the map has left it.
    await tapText(tester, 'Set the pin on the map');
    await swipeMap(tester);
    await tapText(tester, 'Use my current location');
    expect(find.text('$rough $lockedHint'), findsOneWidget);
    expect(map.camera.center.latitude, 18.94);
    await swipeMap(tester);
    expect(map.camera.center.latitude, 18.94);
    await tapText(tester, 'Save address');
    expect(find.textContaining('Move the map so the pin'), findsOneWidget);
    expect(results, isEmpty);

    await tapText(tester, 'Move the pin');
    expect(find.text('$rough $unlockedHint'), findsOneWidget);
    await swipeMap(tester);
    expect(find.textContaining(rough), findsNothing);
    expect(find.text(unlockedHint), findsOneWidget);
    expect(find.textContaining('Move the map so the pin'), findsNothing);
  });

  testWidgets('the words under the map follow what can be done', (tester) async {
    _Tiles.fails = true;
    FakeGeolocator(serviceOn: false);
    await _openNew(tester);
    expect(find.text(lockedHint), findsNothing, reason: 'there is no such button');
    _Tiles.fails = false;
    await tapText(tester, 'Try again');
    expect(find.text(lockedHint), findsOneWidget);
    await tapText(tester, 'Use my current location');
    const problem = 'You can also move the map.';
    expect(find.textContaining(problem), findsOneWidget);
    await tapText(tester, 'Set the pin on the map');
    expect(find.text(lockedHint), findsNothing);
    expect(find.text(unlockedHint), findsOneWidget);
    await swipeMap(tester);
    expect(find.textContaining(problem), findsNothing);
  });

  testWidgets('without its pictures the map says so and stays locked', (tester) async {
    _Tiles.fails = true;
    FakeGeolocator();
    await _openNew(tester);
    const failed = "The map didn't load. Check your internet, or use your current location.";
    expect(find.text(failed), findsOneWidget);
    expect(find.text('Set the pin on the map'), findsNothing);
    await swipeMap(tester);
    await tapText(tester, 'Save address');
    expect(find.textContaining('Move the map so the pin'), findsOneWidget);

    await tapText(tester, 'Use my current location');
    expect(find.textContaining('Move the map so the pin'), findsNothing);
    expect(find.textContaining('the pin is set to your current location'), findsOneWidget);

    _Tiles.fails = false;
    await tapText(tester, 'Try again');
    expect(find.textContaining("The map didn't load"), findsNothing);
  });

  testWidgets('without a pin for the area, the map opens at another area of the shop', (
    tester,
  ) async {
    final fakes = await startTest(prefs: _chosen, loggedIn: true);
    serveAreas(
      fakes.shop,
      areas: [
        {'code': '400001', 'area': 'Fort', 'pin': null},
        {'code': '400002', 'area': 'Kalbadevi', 'pin': null},
        {
          'code': '400005',
          'area': 'Colaba',
          'pin': {'lat': 18.91, 'lng': 72.81},
        },
      ],
    );
    fakes.shop.onGet('/addresses', (s) => s.reply(200, {'items': <Object>[]}));
    await openPage(tester, const AddressFormPage());
    final map = tester.widget<FlutterMap>(find.byType(FlutterMap));
    expect(map.options.initialCenter.latitude, 18.91);
  });

  testWidgets('a landmark can be removed from a saved address', (tester) async {
    final fakes = await startTest(loggedIn: true);
    serveAreas(fakes.shop, serviceable: false);
    fakes.shop
      ..onGet(
        '/addresses',
        (s) => s.reply(200, {
          'items': [addressJson()],
        }),
      )
      ..onPatch('/addresses/$_id', (s) => s.reply(200, addressJson()), data: _body());
    final results = await openPage(tester, const AddressFormPage(id: _id));
    expect(
      find.text("We're not delivering to 400001 right now. You can still save this address."),
      findsOneWidget,
    );
    expect(find.text('Use this address by default'), findsNothing); // it already is
    await tester.enterText(field('Landmark'), '');
    await tapText(tester, 'Save address');
    expect(results, [_id]);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets("the API's mistakes are shown on their fields", (tester) async {
    final fakes = await startTest(loggedIn: true);
    serveAreas(fakes.shop);
    fakes.shop
      ..onGet(
        '/addresses',
        (s) => s.reply(200, {
          'items': [addressJson()],
        }),
      )
      ..onPatch(
        '/addresses/$_id',
        (s) => s.reply(
          400,
          refusal('VALIDATION_FAILED', 'Check the form', [
            {'path': 'location', 'message': 'The pin is 21 km from Fort (400001).'},
            {'path': 'phone', 'message': 'Enter a valid Indian mobile number'},
          ]),
        ),
        data: _body(landmark: 'Near the temple'),
      );
    final results = await openPage(tester, const AddressFormPage(id: _id));
    await tapText(tester, 'Save address');
    expect(find.text('Enter a valid Indian mobile number'), findsOneWidget);
    expect(find.text('The pin is 21 km from Fort (400001).'), findsOneWidget);
    // Perhaps the pincode was wrong, and not the pin.
    await tester.enterText(field('Pincode'), '400005');
    await tester.pump();
    expect(find.text('The pin is 21 km from Fort (400001).'), findsNothing);
    expect(results, isEmpty);
  });

  testWidgets("an address can be named 'Home 2'", (tester) async {
    await _openNew(tester);
    await tapText(tester, 'Other');
    await tester.enterText(field('Name for this address'), 'Home');
    await tester.pump();
    expect(field('Name for this address'), findsOneWidget);
    final chips = tester.widgetList<ChoiceChip>(find.byType(ChoiceChip));
    expect([for (final chip in chips) chip.selected], [false, false, true]);
  });

  testWidgets('an address that was deleted meanwhile says so', (tester) async {
    final fakes = await startTest(loggedIn: true);
    fakes.shop.onGet('/addresses', (s) => s.reply(200, {'items': <Object>[]}));
    await openPage(tester, const AddressFormPage(id: _id));
    expect(find.text('Address not found'), findsOneWidget);
  });

  testWidgets('the list marks the default, and deleting asks first', (tester) async {
    final fakes = await startTest(loggedIn: true);
    const work = 'd00000000000000000000002';
    fakes.shop
      ..onGet(
        '/addresses',
        (s) => s.reply(200, {
          'items': [addressJson(), addressJson(id: work, label: 'Work', isDefault: false)],
        }),
      )
      ..onDelete('/addresses/$work', (s) => s.reply(200, {'ok': true}));
    await pumpPage(tester, const AddressesPage());
    await settle(tester);
    expect(find.text('Default'), findsOneWidget);
    expect(find.text('Make default'), findsOneWidget);
    await tapText(tester, 'Delete');
    fakes.shop.onGet(
      '/addresses',
      (s) => s.reply(200, {
        'items': [addressJson()],
      }),
    );
    await tapText(tester, 'Delete');
    expect(find.text('Work'), findsNothing);
    expect(find.text('Address deleted'), findsOneWidget);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('an address already deleted on another device goes without an error', (tester) async {
    final fakes = await startTest(loggedIn: true);
    const work = 'd00000000000000000000002';
    final gone = refusal('NOT_FOUND', 'Address not found');
    fakes.shop
      ..onGet(
        '/addresses',
        (s) => s.reply(200, {
          'items': [addressJson(), addressJson(id: work, label: 'Work', isDefault: false)],
        }),
      )
      ..onDelete('/addresses/$work', (s) => s.reply(404, gone))
      ..onPatch('/addresses/$work', (s) => s.reply(404, gone), data: {'isDefault': true});
    await pumpPage(tester, const AddressesPage());
    await settle(tester);
    await tapText(tester, 'Delete');
    fakes.shop.onGet(
      '/addresses',
      (s) => s.reply(200, {
        'items': [addressJson()],
      }),
    );
    await tapText(tester, 'Delete');
    expect(find.text('Work'), findsNothing);
    expect(find.text('Address deleted'), findsOneWidget);
    expect(find.text('Address not found'), findsNothing);
    await tester.pump(const Duration(seconds: 5));
  });
}
