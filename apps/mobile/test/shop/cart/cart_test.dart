import 'dart:async';

import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/features/shop/cart/cart_bar.dart';
import 'package:ankitmart/features/shop/cart/cart_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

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

  testWidgets('a long cart says at the button what is wrong, and shows the line', (tester) async {
    final api = await start(items: [for (var i = 0; i < 12; i++) cartItem('v$i', name: 'Rice $i')]);
    api.on('POST /cart/quote', (body) => quoteFor(body, problems: {'v0': 'out_of_stock'}));
    await pumpPage(tester, const CartPage(), size: const Size(400, 700));
    await settle(tester);
    await tester.drag(find.byType(SingleChildScrollView), const Offset(0, -3000));
    await settle(tester);
    final line = find.text('Out of stock');
    expect(tester.getRect(line).bottom, lessThan(0), reason: 'far above the screen');
    expect(find.text("1 item can't be ordered."), findsOneWidget);
    await tester.tap(find.text('Show'));
    await settle(tester);
    expect(tester.getRect(line).top, greaterThan(50));

    api.on('POST /cart/quote', (body) => quoteFor(body, blockers: ['below_min_order']));
    Cart.to.remove('v0');
    await settle(tester);
    expect(find.textContaining('The minimum order is ₹100'), findsNWidgets(2));
    expect(find.text('Show'), findsNothing);
    await closePage(tester);
  });

  testWidgets('without a location, the button says what is missing', (tester) async {
    await start(items: [cartItem('a')]);
    DeliveryLocation.to.clear();
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(find.text('Set your pincode to check out.'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('with nothing that can be ordered there is no amount to pay', (tester) async {
    final api = await start(items: [cartItem('a')]);
    api.on('POST /cart/quote', (body) => quoteFor(body, problems: {'a': 'out_of_stock'}));
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(find.text('Nothing in your cart can be ordered yet.'), findsOneWidget);
    expect(find.text('To pay'), findsNothing);
    expect(find.text('–'), findsOneWidget);
    expect(find.text('₹20'), findsNothing);
    await closePage(tester);
  });

  testWidgets('a closed shop and an area that is switched off say so', (tester) async {
    final api = await start(items: [cartItem('a', qty: 2)]);
    api.on(
      'POST /cart/quote',
      (body) => quoteFor(body, blockers: ['store_closed', 'pincode_not_served']),
    );
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(
      find.text("The shop is closed right now, so we can't take new orders. Your cart is saved."),
      findsNWidgets(2),
    );
    expect(
      find.text("We're not delivering to 400001 right now. Choose another location."),
      findsOneWidget,
    );
    await closePage(tester);
  });

  testWidgets('an order without an answer is asked about here too, also after a restart', (
    tester,
  ) async {
    final api = await start(items: [cartItem('a', qty: 2)]);
    api
      ..on('POST /cart/quote', quoteFor)
      ..on('GET /orders/by-key/lost', (_) => refused('NOT_FOUND', 'Order not found', 404));
    await Get.find<Store>().write('unanswered_order', {
      'key': 'lost',
      'userId': meJson['id'],
      'sentAt': DateTime.now().millisecondsSinceEpoch,
    });
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(
      find.text("Your last order doesn't seem to have been placed. You can place it now."),
      findsOneWidget,
    );
    // It was only late.
    api.on('GET /orders/by-key/lost', (_) => (200, orderJson()));
    await tester.pump(const Duration(seconds: 16));
    await settle(tester);
    expect(find.text('Your order went through'), findsOneWidget);
    expect(find.text('Your cart is empty'), findsOneWidget);
    expect(find.textContaining('Your last order'), findsNothing);
    await tester.pump(const Duration(seconds: 21));
    await closePage(tester);
  });

  testWidgets('with very large text the notice about a lost order scrolls with the cart', (
    tester,
  ) async {
    // The test's own font is about twice as wide as the app's.
    await tester.runAsync(
      () => (FontLoader(
        'PlusJakartaSans',
      )..addFont(rootBundle.load('assets/fonts/PlusJakartaSans.ttf'))).load(),
    );
    tester.platformDispatcher.textScaleFactorTestValue = 2;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    final api = await start(items: [cartItem('a', qty: 2)]);
    api
      ..on('POST /cart/quote', (body) => quoteFor(body, blockers: ['store_closed']))
      ..on('GET /orders/by-key/lost', (_) => noAnswer);
    await Get.find<Store>().write('unanswered_order', {
      'key': 'lost',
      'userId': meJson['id'],
      'sentAt': DateTime.now().millisecondsSinceEpoch,
    });
    await pumpPage(tester, const CartPage(), size: const Size(360, 640));
    await settle(tester);
    expect(tester.takeException(), isNull);
    final notice = find.textContaining("We couldn't confirm your order");
    expect(notice, findsOneWidget);
    await tester.ensureVisible(find.byTooltip('Remove Basmati Rice'));
    await settle(tester);
    expect(find.byTooltip('Remove Basmati Rice').hitTestable(), findsOneWidget);
    expect(notice.hitTestable(), findsNothing);

    Cart.to.items.clear();
    await settle(tester);
    expect(tester.takeException(), isNull);
    expect(notice, findsOneWidget);
    await tester.ensureVisible(find.text('Start shopping'));
    await settle(tester);
    expect(find.text('Start shopping').hitTestable(), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('tapping a line opens the product with that size', (tester) async {
    final api = await start(items: [cartItem('small'), cartItem('big')]);
    final product = productJson(
      variants: [
        variantJson(id: 'small', label: '1 kg'),
        variantJson(id: 'big', label: '5 kg', price: 60000, mrp: 60000),
      ],
    );
    api
      ..on('POST /cart/quote', quoteFor)
      ..on('GET /categories', (_) => (200, {'items': <Object>[]}))
      ..on('GET /products/rice', (_) => (200, product));
    await pumpPage(tester, const CartPage());
    await settle(tester);
    await tester.tap(find.text('Basmati Rice').last);
    await settle(tester);
    expect(find.textContaining('5 kg  ·  '), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('a screen reader says each price with its product', (tester) async {
    final handle = tester.ensureSemantics();
    final api = await start(
      items: [
        cartItem('a', qty: 2, name: 'Besan'),
        cartItem('b'),
      ],
    );
    api.on('POST /cart/quote', (body) => quoteFor(body, problems: {'b': 'out_of_stock'}));
    await pumpPage(tester, const CartPage());
    await settle(tester);
    expect(find.bySemanticsLabel('Basmati Rice, 1 kg, ₹180'), findsOneWidget);
    expect(find.bySemanticsLabel('Basmati Rice, 1 kg, Out of stock'), findsOneWidget);
    expect(find.bySemanticsLabel('Add one more Besan'), findsOneWidget);
    expect(find.byTooltip('Remove Besan'), findsOneWidget);
    handle.dispose();
    await closePage(tester);
  });

  testWidgets('the cart bar takes no space while the cart is empty', (tester) async {
    await start();
    await pumpPage(tester, const Scaffold(bottomNavigationBar: CartBar()));
    expect(tester.getSize(find.byType(CartBar)).height, 0);
    Cart.to.add(cartItem('a', qty: 2));
    await settle(tester);
    expect(find.text('2 items  ·  '), findsOneWidget);
    expect(find.text('₹180'), findsOneWidget);
    expect(tester.getSize(find.byType(CartBar)).height, greaterThan(52));
    Cart.to.remove('a');
    await settle(tester);
    expect(tester.getSize(find.byType(CartBar)).height, 0);
  });
}
