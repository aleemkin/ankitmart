import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/device/push.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/features/shop/checkout/order_sender.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:ankitmart/features/shop/orders/orders_page.dart';
import 'package:ankitmart/go.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

import '../../fakes/orders.dart';
import '../../helpers.dart';

const _upi = {'method': 'upi', 'status': 'pending'};
const _link = 'upi://pay?pa=shop%40okaxis&am=200.00&tn=AM-7K3F9Q';

void main() {
  const tall = Size(400, 2200);

  FakeApi listOf(FakeApi api, List<Map<String, Object?>> orders) => api
    ..on(
      'GET /orders',
      (_) => (200, {'items': orders, 'page': 1, 'hasMore': false, 'total': orders.length}),
    );

  testWidgets('each card in the list says where the order is', (tester) async {
    listOf(await start(), [
      orderJson(id: 'o1', status: 'out_for_delivery'),
      orderJson(id: 'o2', status: 'delivered'),
      orderJson(id: 'o3', status: 'cancelled'),
      orderJson(id: 'o4', delivery: expressDelivery),
      orderJson(id: 'o5', status: 'packed', delivery: expressDelivery),
    ]);
    ShopShell.tab.value = ShopTab.orders;
    await pumpPage(tester, const OrdersPage(), size: tall);
    await settle(tester);
    for (final line in [
      'Out for delivery · Tue, 24 Dec, 7–9 AM',
      'Delivered · Sun, 20 Dec',
      'Cancelled',
      'Express · placed 19 Dec, 3:30 pm',
      'Packed · Express · placed 19 Dec, 3:30 pm',
    ]) {
      expect(find.text(line, findRichText: true), findsOneWidget, reason: line);
    }
    await closePage(tester);
  });

  testWidgets('the list says when it could not be refreshed', (tester) async {
    final api = listOf(await start(), [orderJson()]);
    ShopShell.tab.value = ShopTab.orders;
    await pumpPage(tester, const OrdersPage(), size: tall);
    await settle(tester);
    api.on('GET /orders', (_) => noAnswer);
    Push.to.received.value++;
    await settle(tester);
    expect(find.text("Couldn't refresh. This may be out of date."), findsOneWidget);
    expect(find.text('AM-7K3F9Q'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('an order without an answer is looked for on the empty list, and then shown', (
    tester,
  ) async {
    final api = listOf(await start(), []);
    api.on('GET /orders/by-key/k1', (_) => refused('INTERNAL', 'Down', 500));
    await Get.find<Store>().write('unanswered_order', {
      'key': 'k1',
      'userId': meJson['id'],
      'sentAt': DateTime.now().millisecondsSinceEpoch,
    });
    ShopShell.tab.value = ShopTab.orders;
    await pumpPage(tester, const OrdersPage(), size: tall);
    await settle(tester);
    expect(find.text('No orders yet'), findsOneWidget);
    expect(find.textContaining('If it went through, it will show here.'), findsOneWidget);

    listOf(api, [orderJson()]);
    api.on('GET /orders/by-key/k1', (_) => (200, orderJson()));
    await tester.pump(const Duration(seconds: 15));
    await settle(tester);
    expect(find.text('AM-7K3F9Q'), findsOneWidget);
    expect(find.text('Your order went through'), findsOneWidget);
    expect(OrderSender.to.lost, isNull);
    await closePage(tester);
    await tester.pump(const Duration(seconds: 25));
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
}
