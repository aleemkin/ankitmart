import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/features/shop/checkout/checkout_page.dart';
import 'package:ankitmart/core/state/shop.dart';
import 'package:ankitmart/features/shop/checkout/order_sender.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:ankitmart/features/shop/orders/order_page.dart';
import 'package:ankitmart_api/ankitmart_api.dart' hide OrderPage;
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
    expect(find.text("Your order wasn't placed. This slot can't be chosen."), findsOneWidget);
    expect(find.textContaining("The time you chose isn't available"), findsOneWidget);
    expect(find.text('Choose a delivery time.'), findsOneWidget);
    await tester.tap(place);
    await settle(tester);
    expect(keys(), hasLength(1));

    await tester.tap(find.text('5–7 PM'));
    await settle(tester);
    await tester.tap(place);
    await settle(tester);
    expect(api.sent('POST /orders').last['delivery'], {
      'type': 'slot',
      'slotId': 's2',
      'date': '2026-12-24',
      'slotLabel': '5–7 PM',
    });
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
    // It stays, and no other message takes its place.
    await settle(tester, 80);
    final told = find.textContaining("Your order wasn't placed: prices have changed.");
    expect(told, findsOneWidget);
    expect(find.textContaining('Some prices have changed'), findsNothing);
    api.on('POST /orders', (_) => refused('OUT_OF_STOCK', 'Only 1 left.'));
    await tester.tap(place);
    await settle(tester);
    expect(api.sent('POST /orders').last['expectedTotal'], 22000);
    expect(told, findsNothing);
    expect(find.text("Your order wasn't placed. Only 1 left."), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('an address that is not served blocks the order and says why', (tester) async {
    await prepare(addresses: [addressJson('far', pincode: '500001')]);
    api
      ..on('POST /cart/quote', (body) => quoteFor(body, blockers: ['pincode_not_served']))
      ..on('GET /pincodes/check/500001', (_) => (200, {'code': '500001', 'serviceable': false}));
    await open(tester);
    expect(
      find.text("We're not delivering to 500001 right now. Choose or add another address."),
      findsNWidgets(2),
    );
    await tester.tap(place);
    await settle(tester);
    expect(keys(), isEmpty);
    expect(DeliveryLocation.to.pincode, '400001');
    await closePage(tester);
  });

  testWidgets('a price that changes while checkout is just open is told', (tester) async {
    await prepare();
    await open(tester);
    api.on('POST /cart/quote', (body) => quoteFor(body, price: 10000));
    await tester.pump(const Duration(minutes: 5));
    await settle(tester);
    expect(find.text('Some prices have changed since you added these items.'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('starts with the address tapped in the location sheet', (tester) async {
    await prepare(addresses: [addressJson('home', isDefault: true), addressJson('mom')]);
    DeliveryLocation.to.choose('400001', 'Fort', addressId: 'mom');
    api.on('POST /orders', (_) => refused('OUT_OF_STOCK', 'Only 1 left.'));
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(api.sent('POST /orders').last['addressId'], 'mom');

    // Another one picked here counts instead, also after leaving and coming back.
    await tester.tap(find.text('Home home'));
    await settle(tester);
    expect(DeliveryLocation.to.addressId.value, isNull);
    Get.back<void>();
    await settle(tester);
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(api.sent('POST /orders').last['addressId'], 'home');
    await closePage(tester);
  });

  testWidgets('an address deleted elsewhere is never swapped for another', (tester) async {
    await prepare(addresses: [addressJson('home', isDefault: true), addressJson('office')]);
    api.on('POST /orders', (_) {
      api.on(
        'GET /addresses',
        (_) => (
          200,
          {
            'items': [addressJson('office')],
          },
        ),
      );
      return refused('NOT_FOUND', 'This address was deleted. Please choose another one.', 404);
    });
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(
      find.text('The address you chose was deleted. Please choose another one.'),
      findsOneWidget,
    );
    expect(find.text('Choose a delivery address.'), findsOneWidget);
    await tester.tap(place);
    await settle(tester);
    expect(keys(), hasLength(1));

    await tester.tap(find.text('Home office'));
    await settle(tester);
    expect(find.textContaining('was deleted'), findsNothing);
    await tester.tap(place);
    await settle(tester);
    expect(api.sent('POST /orders').last['addressId'], 'office');
    await closePage(tester);
  });

  testWidgets('a slot whose time the shop changed has to be chosen again', (tester) async {
    await prepare();
    await open(tester);
    await tester.tap(find.text('5–7 PM'));
    await settle(tester);
    final text = jsonEncode(slotsJson).replaceAll('5–7 PM', '9–11 PM');
    api.on('GET /slots', (_) => (200, jsonDecode(text) as Object));
    await tester.pump(const Duration(minutes: 5));
    await settle(tester);
    expect(find.textContaining("The time you chose isn't available any more"), findsOneWidget);
    expect(find.text('Choose a delivery time.'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('a way of paying that was picked is never swapped for the other', (tester) async {
    await prepare();
    await open(tester);
    await tester.tap(find.text('Pay on delivery'));
    await settle(tester);
    api.settings['codEnabled'] = false;
    await tester.pump(const Duration(minutes: 5));
    await settle(tester);
    final gone = find.text("Pay on delivery isn't available any more. Please choose how to pay.");
    expect(gone, findsOneWidget);
    expect(find.text('Choose how to pay.'), findsOneWidget);
    await tester.tap(place);
    await settle(tester);
    expect(keys(), isEmpty);
    // Also after leaving and coming back.
    Get.back<void>();
    await settle(tester);
    await open(tester);
    expect(gone, findsOneWidget);
    await tester.tap(find.text('Pay now by UPI'));
    await settle(tester);
    expect(gone, findsNothing);
    expect(find.text('Place order · pay ₹200 by UPI'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('who has not picked gets the way of paying that is on', (tester) async {
    await prepare();
    await open(tester);
    api.settings['upiEnabled'] = false;
    await tester.pump(const Duration(minutes: 5));
    await settle(tester);
    expect(find.text('Place order · ₹200'), findsOneWidget);
    expect(find.textContaining("isn't available any more"), findsNothing);
    await closePage(tester);
  });

  testWidgets('without internet it says that nothing was sent', (tester) async {
    await prepare();
    api.on('POST /orders', (_) => throw const SocketException('Failed host lookup: x'));
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(
      find.text(
        "You're offline, so your order wasn't sent. Connect to the internet, then tap Place "
        'order again.',
      ),
      findsOneWidget,
    );
    expect(find.textContaining("couldn't confirm"), findsNothing);
    await closePage(tester);
  });

  testWidgets('after a lost answer, a changed order opens the one that went through', (
    tester,
  ) async {
    await prepare();
    api.on('POST /orders', (_) => noAnswer);
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    await tester.tap(find.text('Pay on delivery'));
    await settle(tester);
    api.on(
      'POST /orders',
      (_) => (201, orderJson(payment: const {'method': 'upi', 'status': 'pending'})),
    );
    await tester.tap(place);
    await settle(tester);
    expect(keys().toSet(), hasLength(1));
    expect(find.textContaining("Your earlier order went through, so we didn't"), findsOneWidget);
    expect(find.textContaining('to be paid by UPI'), findsOneWidget);
    expect(find.text('Your order is placed.'), findsNothing);
    expect(ShopShell.tab.value, ShopTab.orders);
    await tester.pump(const Duration(seconds: 21));
    await closePage(tester);
  });

  group('an order that got no answer and was not placed, after a restart', () {
    // Not the address, time and way of paying that checkout starts with by itself.
    Future<void> lose(WidgetTester tester, {bool areaFollows = false}) async {
      await prepare(
        addresses: [
          addressJson('home', isDefault: true),
          addressJson('mom', pincode: '400002'),
        ],
      );
      // The shop follows to the address's area, unless the internet fails here too.
      api.on(
        'GET /pincodes/check/400002',
        (_) => areaFollows
            ? (200, {'code': '400002', 'serviceable': true, 'area': 'Kalbadevi'})
            : noAnswer,
      );
      api.on('POST /orders', (body) {
        final key = body['idempotencyKey'];
        api.on('GET /orders/by-key/$key', (_) => refused('NOT_FOUND', 'Order not found', 404));
        return noAnswer;
      });
      await open(tester);
      await tester.tap(find.text('Home mom'));
      await tester.tap(find.text('5–7 PM'));
      await tester.tap(find.text('Pay on delivery'));
      await settle(tester);
      await tester.tap(place);
      await settle(tester);
      Get.back<void>();
      await settle(tester);
      // The app was closed: only what is kept on the phone is left.
      await Get.delete<OrderSender>(force: true);
    }

    testWidgets('starts with what was sent', (tester) async {
      await lose(tester);
      await open(tester);
      expect(find.textContaining("doesn't seem to have been placed"), findsOneWidget);
      await tester.tap(place);
      await settle(tester);
      final [first, second] = api.sent('POST /orders');
      expect(second['addressId'], 'mom');
      expect(second, first);
      await closePage(tester);
    });

    testWidgets('what is gone meanwhile has to be chosen again', (tester) async {
      await lose(tester);
      final slots = jsonEncode(slotsJson).replaceAll('5–7 PM', '9–11 PM');
      api
        ..on(
          'GET /addresses',
          (_) => (
            200,
            {
              'items': [addressJson('home', isDefault: true)],
            },
          ),
        )
        ..on('GET /slots', (_) => (200, jsonDecode(slots) as Object))
        ..settings['codEnabled'] = false;
      unawaited(Shop.to.settings.load());
      await settle(tester);
      await open(tester);
      expect(find.textContaining('The address you chose was deleted'), findsOneWidget);
      expect(find.textContaining("The time you chose isn't available any more"), findsOneWidget);
      expect(find.textContaining("Pay on delivery isn't available any more"), findsOneWidget);
      await tester.tap(place);
      await settle(tester);
      expect(keys(), hasLength(1));
      await closePage(tester);
    });

    testWidgets('another area chosen since counts instead', (tester) async {
      await lose(tester, areaFollows: true);
      expect(DeliveryLocation.to.pincode, '400002');
      DeliveryLocation.to.choose('400001', 'Fort');
      await open(tester);
      await tester.tap(place);
      await settle(tester);
      expect(api.sent('POST /orders').last['addressId'], 'home');
      await closePage(tester);
    });

    testWidgets('is nothing to somebody else', (tester) async {
      await lose(tester);
      Shop.to.me.set(Me.fromJson({...meJson, 'id': 'b' * 24}));
      await open(tester);
      expect(find.textContaining('last order'), findsNothing);
      expect(find.text('Place order · pay ₹200 by UPI'), findsOneWidget);
      await closePage(tester);
    });
  });

  testWidgets('a lost order that went through is opened, as after placing it', (tester) async {
    await prepare();
    api.on('POST /orders', (body) {
      api.on('GET /orders/by-key/${body['idempotencyKey']}', (_) => noAnswer);
      return noAnswer;
    });
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    expect(find.textContaining("We couldn't confirm your order"), findsOneWidget);
    api.on('GET /orders/by-key/${keys().single}', (_) => (200, orderJson()));
    await tester.pump(const Duration(seconds: 16));
    await settle(tester);
    expect(Cart.to.items, isEmpty);
    expect(find.byType(OrderPage), findsOneWidget);
    expect(find.text('Your order is placed.'), findsOneWidget);
    expect(find.byType(SnackBar), findsNothing);
    expect(ShopShell.tab.value, ShopTab.orders);
    Get.back<void>();
    await settle(tester);
    expect(find.byType(CheckoutPage), findsNothing);
    expect(find.text('Shop'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('a lost order found while another page is open waits for coming back', (
    tester,
  ) async {
    await prepare();
    final found = Completer<(int, Object)>();
    api.on('POST /orders', (body) {
      api.on('GET /orders/by-key/${body['idempotencyKey']}', (_) => found.future);
      return noAnswer;
    });
    await open(tester);
    await tester.tap(place);
    await settle(tester);
    unawaited(Get.to<void>(() => const Scaffold(body: Text('Above'))));
    await settle(tester);
    found.complete((200, orderJson()));
    await settle(tester);
    expect(find.text('Above'), findsOneWidget);
    expect(find.byType(OrderPage), findsNothing);
    Get.back<void>();
    await settle(tester);
    await settle(tester);
    expect(find.byType(OrderPage), findsOneWidget);
    expect(find.text('Your order is placed.'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('a login that ends during checkout keeps the choices', (tester) async {
    await prepare(addresses: [addressJson('home', isDefault: true), addressJson('mom')]);
    api.on('POST /orders', (_) => refused('OUT_OF_STOCK', 'Only 1 left.'));
    await open(tester);
    await tester.tap(find.text('Home mom'));
    await settle(tester);
    await shopApi.session.clear();
    await settle(tester);
    expect(find.textContaining('Log in to place your order'), findsOneWidget);
    await shopApi.session.signIn(accessToken: 'token', refreshToken: 'refresh');
    await settle(tester);
    await tester.tap(place);
    await settle(tester);
    expect(api.sent('POST /orders').last['addressId'], 'mom');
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
