import 'package:ankitmart/features/shop/orders/order_page.dart';
import 'package:ankitmart/features/shop/orders/orders_page.dart';
import 'package:ankitmart/features/shop/orders/payment/utr_form.dart';
import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/device/push.dart';
import 'package:ankitmart/go.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

import '../../fakes/orders.dart';
import '../../helpers.dart';

const _upi = {'method': 'upi', 'status': 'pending'};
const _link = 'upi://pay?pa=shop%40okaxis&am=200.00&tn=AM-7K3F9Q';

void main() {
  const tall = Size(400, 2200);

  Future<FakeApi> open(WidgetTester tester, Map<String, Object?> order) async {
    final api = await start();
    api.on('GET /orders/o1', (_) => (200, order));
    await pumpPage(tester, const OrderPage(id: 'o1'), size: tall);
    await settle(tester);
    return api;
  }

  test('a UTR number is exactly 12 digits', () {
    expect(utrProblem('123456789012'), isNull);
    expect(utrProblem('12345678901'), isNotNull);
    expect(utrProblem('1234567890123'), isNotNull);
    expect(utrHint('123'), '3 of 12 digits');
    expect(utrHint('1234567890123'), "That's 13 digits. The UTR number has exactly 12.");
  });

  testWidgets('the UTR number is confirmed first and sent once', (tester) async {
    final api = await open(tester, orderJson(payment: _upi, upiLink: _link));
    api.on('POST /orders/o1/payment', (body) {
      final paid = orderJson(payment: {..._upi, 'status': 'submitted', 'utr': body['utr']});
      api.on('GET /orders/o1', (_) => (200, paid));
      return (200, paid);
    });
    final send = find.text('Send UTR number');
    await tester.enterText(find.byType(TextField), '12345');
    await tester.tap(send);
    await settle(tester);
    expect(find.text('The UTR is the 12-digit number in your UPI app'), findsOneWidget);

    await tester.enterText(find.byType(TextField), '123456789012');
    await tester.tap(send);
    await settle(tester);
    expect(find.textContaining('1234 5678 9012'), findsOneWidget);
    await tester.tap(find.text('Check again'));
    await settle(tester);
    expect(api.sent('POST /orders/o1/payment'), isEmpty);

    await tester.tap(send);
    await settle(tester);
    await tester.tap(find.text('Yes, send it'));
    await settle(tester);
    expect(api.sent('POST /orders/o1/payment'), [
      {'utr': '123456789012'},
    ]);
    expect(find.byType(UtrForm), findsNothing);
    expect(find.textContaining('We got your UTR number 123456789012'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('without a UPI app it says what to do instead', (tester) async {
    await open(tester, orderJson(payment: _upi, upiLink: _link));
    // No plugin answers in tests, just as no app answers on such a phone.
    await tester.tap(find.text('Pay with a UPI app'));
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 100)));
    await settle(tester);
    expect(find.textContaining('No UPI app was found on this phone'), findsWidgets);
    expect(find.textContaining('pay when your order is delivered'), findsOneWidget);
    expect(find.text('shop@okaxis'), findsNothing);
    await closePage(tester);
  });

  testWidgets('a UTR number that was already used can be corrected', (tester) async {
    final api = await open(tester, orderJson(payment: _upi, upiLink: _link));
    api.on(
      'POST /orders/o1/payment',
      (_) => refused('UTR_ALREADY_USED', 'This UTR was already used for another order.'),
    );
    await tester.enterText(find.byType(TextField), '123456789012');
    await tester.tap(find.text('Send UTR number'));
    await settle(tester);
    await tester.tap(find.text('Yes, send it'));
    await settle(tester);
    expect(find.text('This UTR was already used for another order.'), findsOneWidget);
    expect(find.text('123456789012'), findsOneWidget, reason: 'what was typed stays');
    await closePage(tester);
  });

  testWidgets('cancelling says what happens to the money, and sends the reason', (tester) async {
    final api = await open(
      tester,
      orderJson(payment: {'method': 'upi', 'status': 'verified', 'utr': '123456789012'}),
    );
    api.on('POST /orders/o1/cancel', (_) {
      api.on('GET /orders/o1', (_) => (200, orderJson(status: 'cancelled')));
      return (200, orderJson(status: 'cancelled'));
    });
    await tester.tap(find.text('Cancel order'));
    await settle(tester);
    expect(
      find.text("We'll send your UPI payment back to you. You can't undo this."),
      findsOneWidget,
    );
    await tester.enterText(find.byType(TextField), ' Wrong address ');
    await tester.tap(find.text('Cancel order').last);
    await settle(tester);
    expect(api.sent('POST /orders/o1/cancel'), [
      {'reason': 'Wrong address'},
    ]);
    expect(find.text('Your order was cancelled'), findsOneWidget);
    expect(find.text('You cancelled this order.'), findsOneWidget);
    expect(find.text('Cancel order'), findsNothing);
    await closePage(tester);
  });

  testWidgets('a packed order cannot be cancelled', (tester) async {
    await open(tester, orderJson(status: 'packed'));
    expect(find.text('Cancel order'), findsNothing);
    expect(find.textContaining('Your order is packed'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('a rejected payment asks to call, with one call button', (tester) async {
    await open(
      tester,
      orderJson(payment: {'method': 'upi', 'status': 'rejected', 'utr': '123456789012'}),
    );
    expect(find.textContaining('or pay when your order is delivered'), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('follows an open order, and stops when it is over or closed', (tester) async {
    final api = await open(tester, orderJson());
    int asked() => api.sent('GET /orders/o1').length;
    expect(asked(), 1);
    await tester.pump(const Duration(seconds: 31));
    expect(asked(), 2);
    api.on('GET /orders/o1', (_) => (200, orderJson(status: 'delivered')));
    await tester.pump(const Duration(seconds: 30));
    await settle(tester);
    expect(asked(), 3);
    await tester.pump(const Duration(minutes: 3));
    expect(asked(), 3, reason: 'nothing more to wait for');
    await closePage(tester);
    await tester.pump(const Duration(minutes: 3));
    expect(asked(), 3);
  });

  testWidgets('the list loads more at its end, and is empty after logging out', (tester) async {
    final api = await start();
    var page = 0;
    api.on('GET /orders', (_) {
      page++;
      return (
        200,
        {
          'items': [orderJson(id: 'o$page')],
          'page': page,
          'hasMore': page < 3,
          'total': 3,
        },
      );
    });
    await pumpPage(tester, const OrdersPage(), size: tall);
    await settle(tester);
    expect(api.sent('GET /orders'), isEmpty, reason: 'the tab is not open yet');
    ShopShell.tab.value = ShopTab.orders;
    await settle(tester, 15);
    expect(find.text('AM-7K3F9Q'), findsNWidgets(3));
    expect(api.sent('GET /orders'), hasLength(3));
    await shopApi.session.clear();
    await settle(tester);
    expect(find.text('AM-7K3F9Q'), findsNothing);
    expect(find.text('Log in'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('the list is loaded again after an order page and after a push', (tester) async {
    final api = await start();
    var order = orderJson(payment: _upi, upiLink: _link);
    api
      ..on('GET /orders/o1', (_) => (200, order))
      ..on(
        'GET /orders',
        (_) => (
          200,
          {
            'items': [order],
            'page': 1,
            'hasMore': false,
            'total': 1,
          },
        ),
      );
    ShopShell.tab.value = ShopTab.orders;
    await pumpPage(tester, const OrdersPage(), size: tall);
    await settle(tester);
    expect(find.text('Waiting for your UPI payment'), findsOneWidget);

    // Opened as checkout and notifications do, not by a tap in the list.
    Go.order('o1').ignore();
    await settle(tester);
    order = orderJson(payment: {..._upi, 'status': 'submitted', 'utr': '123456789012'});
    final asked = api.sent('GET /orders/o1').length;
    Push.to.received.value++;
    await settle(tester);
    expect(api.sent('GET /orders/o1'), hasLength(asked + 1));
    Get.back<void>();
    await settle(tester);
    expect(find.text('Payment being checked'), findsOneWidget);

    order = orderJson(status: 'cancelled');
    Push.to.received.value++;
    await settle(tester);
    expect(find.text('Payment being checked'), findsNothing);
    final lists = api.sent('GET /orders').length;
    await tester.pump(const Duration(minutes: 5));
    expect(api.sent('GET /orders'), hasLength(lists), reason: 'never on a timer');
    await closePage(tester);
  });

  testWidgets('fits a small phone with large text', (tester) async {
    final api = await start();
    api.on('GET /orders/o1', (_) => (200, orderJson(payment: _upi, upiLink: _link)));
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await pumpPage(tester, const OrderPage(id: 'o1'), size: const Size(360, 700));
    await settle(tester);
    expect(tester.takeException(), isNull);
    await closePage(tester);
  });
}
