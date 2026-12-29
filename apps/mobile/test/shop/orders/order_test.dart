import 'package:ankitmart/core/text/format.dart';
import 'package:ankitmart/features/shop/orders/order_details.dart';
import 'package:ankitmart/features/shop/orders/order_page.dart';
import 'package:ankitmart_api/ankitmart_api.dart' show Order;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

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

  testWidgets('a failed refresh says the page may be old, until the next good one', (tester) async {
    const stale = "Couldn't refresh. This may be out of date.";
    final api = await open(tester, orderJson());
    expect(find.text(stale), findsNothing);
    api.on('GET /orders/o1', (_) => noAnswer);
    await tester.pump(const Duration(seconds: 31));
    await settle(tester);
    expect(find.text(stale), findsOneWidget);
    expect(find.text('Placed'), findsOneWidget);
    api.on('GET /orders/o1', (_) => (200, orderJson(status: 'packed')));
    await tester.pump(const Duration(seconds: 30));
    await settle(tester);
    expect(find.text(stale), findsNothing);
    await closePage(tester);
  });

  Map<String, Object?> slotOn(DateTime start) {
    final india = toIndia(start).toIso8601String();
    return {
      'type': 'slot',
      'slot': {
        'date': india.substring(0, 10),
        'label': '7–9 AM',
        'startTime': india.substring(11, 16),
      },
    };
  }

  test('an order is overdue 3 hours after its slot started, on that day', () {
    final now = DateTime.now();
    bool overdue(String status, Duration after) =>
        isOverdue(Order.fromJson(orderJson(status: status, delivery: slotOn(now))), now.add(after));
    expect(overdue('confirmed', const Duration(hours: 2, minutes: 55)), isFalse);
    expect(overdue('confirmed', const Duration(hours: 3, minutes: 1)), isTrue);
    expect(overdue('delivered', const Duration(hours: 5)), isFalse);
    final express = Order.fromJson(orderJson(delivery: expressDelivery));
    expect(isOverdue(express), isFalse);
  });

  testWidgets(
    "today's slot is long over: asks to call, and promises no time",
    (tester) async {
      final start = DateTime.now().subtract(const Duration(hours: 4));
      await open(tester, orderJson(status: 'confirmed', delivery: slotOn(start)));
      expect(find.text("Not here yet? Please call the shop to ask when it's coming."), findsOne);
      expect(find.textContaining('Comes'), findsNothing);
      expect(find.text('Due ${formatDay(indiaDay())}, 7–9 AM'), findsOneWidget);
      await closePage(tester);
    },
    skip: toIndia(DateTime.now()).hour < 4, // the slot would be yesterday's
  );

  testWidgets('a late order says when it was due, instead of when it comes', (tester) async {
    const due = {
      'type': 'slot',
      'slot': {'date': '2026-12-20', 'label': '7–9 AM', 'startTime': '07:00'},
    };
    await open(tester, orderJson(status: 'confirmed', delivery: due));
    expect(find.text('This order is late. It was due Sun, 20 Dec, 7–9 AM.'), findsOneWidget);
    expect(find.textContaining('Comes'), findsNothing);
    await closePage(tester);
  });

  testWidgets('a late Express order says so', (tester) async {
    await open(tester, orderJson(delivery: expressDelivery));
    expect(find.text('This order is late.'), findsOneWidget);
    expect(find.textContaining('as soon as possible'), findsNothing);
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
