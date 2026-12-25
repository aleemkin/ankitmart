import 'dart:async';

import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/features/shop/checkout/checkout_page.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

import '../../fakes/orders.dart';
import '../../helpers.dart';

void main() {
  late FakeApi api;

  Future<void> open(WidgetTester tester) async {
    await pumpPage(tester, const Scaffold(body: Text('Shop')), size: const Size(400, 1600));
    unawaited(Get.to<void>(() => const CheckoutPage()));
    await settle(tester);
  }

  Future<void> prepare({List<Object>? addresses}) async {
    api = await start(items: [cartItem('a', qty: 2)]);
    api
      ..on(
        'GET /addresses',
        (_) => (
          200,
          {
            'items': addresses ?? [addressJson('home')],
          },
        ),
      )
      ..on('GET /slots', (_) => (200, slotsJson))
      ..on('POST /cart/quote', quoteFor)
      ..on('GET /orders', (_) => (200, {'items': [], 'page': 1, 'hasMore': false, 'total': 0}))
      ..on('GET /orders/o1', (_) => (200, orderJson()));
  }

  final place = find.textContaining('Place order');
  List<Object?> keys() => [for (final body in api.sent('POST /orders')) body['idempotencyKey']];

  testWidgets('sends what was chosen and opens the order', (tester) async {
    await prepare(
      addresses: [
        addressJson('far', pincode: '400002', isDefault: true),
        addressJson('near'),
      ],
    );
    api.on('POST /orders', (_) => (201, orderJson()));
    await open(tester);
    expect(find.text('Place order · pay ₹200 by UPI'), findsOneWidget);

    await tester.tap(find.text('Express delivery'));
    await tester.tap(find.text('Pay on delivery'));
    await settle(tester);
    await tester.tap(find.text('Place order · ₹230'));
    await settle(tester);

    final body = api.sent('POST /orders').single;
    expect(body['addressId'], 'near', reason: 'the area the customer shops in comes first');
    expect(body['delivery'], {'type': 'express'});
    expect(body['paymentMethod'], 'cod');
    expect(body['expectedTotal'], 23000);
    expect(Cart.to.items, isEmpty);
    expect(ShopShell.tab.value, ShopTab.orders);
    expect(find.text('Your order is placed.'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('without an answer it says so, and trying again keeps the key', (tester) async {
    await prepare();
    api.on('POST /orders', (_) => noAnswer);
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(find.textContaining("We couldn't confirm your order"), findsOneWidget);
    expect(Cart.to.count, 2);
    await tester.tap(place);
    await settle(tester);
    expect(keys(), hasLength(2));
    expect(keys().toSet(), hasLength(1));
    await closePage(tester);
  });

  testWidgets('a double tap sends once, and leaving meanwhile still tells the result', (
    tester,
  ) async {
    await prepare();
    final answer = Completer<(int, Object)>();
    api.on('POST /orders', (_) => answer.future);
    await open(tester);
    await tester.tap(place);
    await tester.tap(place);
    await tester.pump();
    expect(find.text('Placing your order…'), findsOneWidget);
    Get.back<void>();
    await settle(tester);
    expect(find.byType(CheckoutPage), findsNothing);
    answer.complete((201, orderJson()));
    await settle(tester);
    expect(keys(), hasLength(1));
    expect(find.text('Your order is placed. You can see it in Your orders.'), findsOneWidget);
    expect(Cart.to.items, isEmpty);
    await closePage(tester);
  });

  testWidgets('a slot that closed has to be chosen again, never swapped', (tester) async {
    await prepare();
    api.on('POST /orders', (_) => refused('SLOT_UNAVAILABLE', "This slot can't be chosen."));
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(find.text("This slot can't be chosen."), findsOneWidget);
    expect(find.textContaining("The time you chose isn't available"), findsOneWidget);
    expect(find.text('Choose a delivery time.'), findsOneWidget);
    await tester.tap(place);
    await settle(tester);
    expect(keys(), hasLength(1));

    await tester.tap(find.text('5–7 PM'));
    await settle(tester);
    await tester.tap(place);
    await settle(tester);
    expect((api.sent('POST /orders').last['delivery'] as Map)['slotId'], 's2');
    await closePage(tester);
  });

  testWidgets('a changed total is shown before ordering again', (tester) async {
    await prepare();
    api.on('POST /orders', (_) {
      api.on('POST /cart/quote', (body) => quoteFor(body, price: 10000));
      return refused('CONFLICT', 'Prices have changed.');
    });
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(find.text('Place order · pay ₹220 by UPI'), findsOneWidget);
    await tester.tap(place);
    await settle(tester);
    expect(api.sent('POST /orders').last['expectedTotal'], 22000);
    await closePage(tester);
  });

  testWidgets('an address that is not served blocks the order and says why', (tester) async {
    await prepare(addresses: [addressJson('far', pincode: '500001')]);
    api
      ..on('POST /cart/quote', (body) => quoteFor(body, blockers: ['pincode_not_served']))
      ..on('GET /pincodes/check/500001', (_) => (200, {'code': '500001', 'serviceable': false}));
    await open(tester);
    expect(
      find.text("We don't deliver to 500001 yet. Choose or add another address."),
      findsNWidgets(2),
    );
    await tester.tap(place);
    await settle(tester);
    expect(keys(), isEmpty);
    expect(DeliveryLocation.to.pincode, '400001');
    await closePage(tester);
  });

  testWidgets('no address yet: asks for one and prices the chosen area', (tester) async {
    await prepare(addresses: []);
    await open(tester);
    expect(find.text('Add a delivery address to place your order.'), findsOneWidget);
    expect(api.sent('POST /cart/quote').last['pincode'], '400001');
    await closePage(tester);
  });

  testWidgets('fits a small phone with large text', (tester) async {
    await prepare();
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await pumpPage(tester, const CheckoutPage(), size: const Size(360, 700));
    await settle(tester);
    expect(tester.takeException(), isNull);
    await closePage(tester);
  });
}
