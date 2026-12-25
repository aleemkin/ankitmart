import 'dart:convert';

import 'package:ankitmart/features/shop/account/addresses/address_form_page.dart';
import 'package:ankitmart/features/shop/account/addresses/addresses_page.dart';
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

void main() {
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
    await tester.ensureVisible(find.byType(FlutterMap));
    await tester.pump();
    await tester.drag(find.byType(FlutterMap), const Offset(0, -80));
    await settle(tester);
    expect(find.textContaining('Move the map so the pin'), findsNothing);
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
    expect(find.textContaining('You can still save this address'), findsOneWidget);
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
}
