import 'dart:async';

import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/core/state/shop.dart';
import 'package:ankitmart/features/shop/home/home_page.dart';
import 'package:ankitmart/features/shop/home/shop_terms.dart';
import 'package:ankitmart_api/ankitmart_api.dart' show Settings;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/catalog.dart';
import '../../helpers.dart';

Future<void> load(WidgetTester tester) async {
  for (var i = 0; i < 5; i++) {
    await tester.pump(const Duration(milliseconds: 120));
  }
}

void main() {
  testWidgets('a row per category; an empty one is hidden and a failed one can be tried again', (
    tester,
  ) async {
    final fakes = await startTest(prefs: fort);
    fakes
      ..banners([])
      ..categories([categoryJson('Staples'), categoryJson('Snacks'), categoryJson('Dairy')])
      ..products(pageJson(['Rice']), category: 'staples')
      ..products(pageJson([]), category: 'snacks')
      ..products({'error': 'broken'}, category: 'dairy', status: 500);
    await pumpPage(tester, const HomePage(), size: const Size(400, 1600));
    await load(tester);
    expect(find.text('Rice'), findsOneWidget);
    expect(find.text('Fort'), findsOneWidget);
    // The tile, and for Staples and Dairy also the row's title.
    expect(find.text('Staples'), findsNWidgets(2));
    expect(find.text('Snacks'), findsOneWidget);
    expect(find.text('Dairy'), findsNWidgets(2));

    fakes.products(pageJson(['Curd']), category: 'dairy');
    await tester.tap(find.text('Try again'));
    await load(tester);
    expect(find.text('Curd'), findsOneWidget);
  });

  testWidgets('rows are loaded for a new delivery location', (tester) async {
    final fakes = await startTest(prefs: fort);
    fakes
      ..banners([])
      ..categories([categoryJson('Staples')])
      ..products(pageJson(['Rice']), category: 'staples')
      ..products(pageJson(['Mangoes']), category: 'staples', pincode: '400005');
    await pumpPage(tester, const HomePage(), size: const Size(400, 1600));
    await load(tester);
    DeliveryLocation.to.choose('400005', 'Colaba');
    await tester.pump();
    expect(find.text('Rice'), findsNothing);
    await load(tester);
    expect(find.text('Mangoes'), findsOneWidget);
  });

  testWidgets('says first that the shop is closed', (tester) async {
    final fakes = await startTest(prefs: fort);
    fakes
      ..banners([])
      ..categories([])
      ..shop.onGet(
        '/settings/public',
        (server) => server.reply(200, {...settingsJson, 'storeOpen': false}),
      );
    unawaited(Shop.to.settings.load());
    await pumpPage(tester, const HomePage());
    await load(tester);
    expect(find.textContaining('The shop is closed right now'), findsOneWidget);
  });

  testWidgets('banners move on by themselves, but not while touched', (tester) async {
    final fakes = await startTest(prefs: fort);
    fakes
      ..categories([])
      ..banners([
        for (final id in ['1', '2'])
          {
            'id': id,
            'image': {'id': id, 'url': 'http://localhost/$id.webp'},
            'sortOrder': 0,
            'isActive': true,
          },
      ]);
    await pumpPage(tester, const HomePage());
    await load(tester);
    final pages = tester.widget<PageView>(find.byType(PageView)).controller!;
    final start = pages.page!;
    final finger = await tester.startGesture(tester.getCenter(find.byType(PageView)));
    await tester.pump(const Duration(seconds: 12));
    expect(pages.page, start);
    await finger.up();
    await tester.pump(const Duration(seconds: 5));
    await load(tester);
    expect(pages.page, start + 1);
    await tester.pumpWidget(const SizedBox());
  });

  test('the terms say only what the shop offers', () {
    List<String> terms(Map<String, Object> changes) => [
      for (final (_, text) in shopTerms(Settings.fromJson({...settingsJson, ...changes}))) text,
    ];
    expect(terms({}), [
      'Delivery ₹20',
      'Express delivery +₹30',
      'Pay by UPI or cash on delivery',
      'Pick your delivery slot',
      'See each step of your order',
      'Minimum order ₹100',
    ]);
    expect(terms({'deliveryFee': 0, 'expressEnabled': false, 'upiVpa': '', 'minOrderValue': 0}), [
      'Free delivery',
      'Pay by cash on delivery',
      'Pick your delivery slot',
      'See each step of your order',
    ]);
  });
}
