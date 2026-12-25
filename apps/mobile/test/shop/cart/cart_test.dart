import 'dart:async';

import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/features/shop/cart/cart_bar.dart';
import 'package:ankitmart/features/shop/cart/cart_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/orders.dart';
import '../../helpers.dart';

void main() {
  bool canCheckout(WidgetTester tester) =>
      tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Checkout')).onPressed != null;

  testWidgets('marks what cannot be ordered, with one tap to fix it', (tester) async {
    final api = await start(items: [cartItem('a', qty: 3), cartItem('b'), cartItem('c', qty: 2)]);
    api.on(
      'POST /cart/quote',
      (body) => quoteFor(body, problems: {'b': 'not_in_pincode'}, stock: {'a': 2}),
    );
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(find.text('Only 2 left'), findsOneWidget);
    expect(find.text('Not delivered to 400001'), findsOneWidget);
    expect(
      find.text("Some items can't be ordered as they are. Please change or remove them."),
      findsOneWidget,
    );
    expect(canCheckout(tester), isFalse);

    await tester.tap(find.text('Change to 2'));
    await tester.tap(find.widgetWithText(OutlinedButton, 'Remove'));
    await settle(tester);
    expect([Cart.to.qtyOf('a'), Cart.to.qtyOf('b')], [2, 0]);
    expect(canCheckout(tester), isTrue);
    await closePage(tester);
  });

  testWidgets('an answer for an older cart never enables checkout', (tester) async {
    final api = await start(items: [cartItem('a', qty: 2)]);
    final slow = Completer<(int, Object)>();
    api.on('POST /cart/quote', (_) => slow.future);
    await pumpPage(tester, const CartPage());
    await settle(tester);
    final first = api.sent('POST /cart/quote').single;

    // The quantity changes while the first answer is on its way.
    final second = Completer<(int, Object)>();
    api.on('POST /cart/quote', (_) => second.future);
    Cart.to.setQty('a', 3);
    await tester.pump(const Duration(milliseconds: 400));
    expect(api.sent('POST /cart/quote'), hasLength(2));
    slow.complete(quoteFor(first));
    await settle(tester);
    expect(canCheckout(tester), isFalse);

    second.complete(quoteFor(api.sent('POST /cart/quote').last));
    await settle(tester);
    expect(canCheckout(tester), isTrue);
    expect(find.text('₹290'), findsWidgets);

    // From the tap on, the old total counts no more.
    Cart.to.setQty('a', 4);
    await tester.pump();
    expect(canCheckout(tester), isFalse);
    await closePage(tester);
  });

  testWidgets('quick taps are asked once, and another location asks again', (tester) async {
    final api = await start(items: [cartItem('a', qty: 2)]);
    api.on('POST /cart/quote', quoteFor);
    await pumpPage(tester, const CartPage());
    await settle(tester);
    for (final qty in [3, 4, 5]) {
      Cart.to.setQty('a', qty);
      await tester.pump(const Duration(milliseconds: 50));
    }
    await settle(tester);
    expect(api.sent('POST /cart/quote'), hasLength(2));
    DeliveryLocation.to.choose('400002', 'Kalbadevi');
    await settle(tester);
    expect(api.sent('POST /cart/quote').last['pincode'], '400002');
    await closePage(tester);
    Cart.to.setQty('a', 1);
    await tester.pump(const Duration(seconds: 1));
    expect(api.sent('POST /cart/quote'), hasLength(3), reason: 'a closed page asks nothing');
  });

  testWidgets('says when prices changed, and saves them', (tester) async {
    final api = await start(items: [cartItem('a', qty: 2)]);
    api.on('POST /cart/quote', (body) => quoteFor(body, price: 9500));
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(find.text('Some prices have changed since you added these items.'), findsOneWidget);
    expect(Cart.to.total, 19000);
    expect(api.sent('POST /cart/quote'), hasLength(1));
    await closePage(tester);
  });

  testWidgets('without an answer, checkout waits and can be tried again', (tester) async {
    final api = await start(items: [cartItem('a', qty: 2)]);
    api.on('POST /cart/quote', (_) => noAnswer);
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(canCheckout(tester), isFalse);
    api.on('POST /cart/quote', quoteFor);
    await tester.tap(find.text('Try again'));
    await settle(tester);
    expect(canCheckout(tester), isTrue);
    await closePage(tester);
  });

  testWidgets('the cart bar takes no space while the cart is empty', (tester) async {
    await start();
    await pumpPage(tester, const Scaffold(bottomNavigationBar: CartBar()));
    expect(tester.getSize(find.byType(CartBar)).height, 0);
    Cart.to.add(cartItem('a', qty: 2));
    await settle(tester);
    expect(find.text('2 items  ·  ₹180'), findsOneWidget);
    expect(tester.getSize(find.byType(CartBar)).height, greaterThan(52));
    Cart.to.remove('a');
    await settle(tester);
    expect(tester.getSize(find.byType(CartBar)).height, 0);
  });
}
