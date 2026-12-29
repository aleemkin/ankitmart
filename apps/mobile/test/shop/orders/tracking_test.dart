import 'package:ankitmart/features/shop/orders/tracking/delivery_map.dart';
import 'package:ankitmart/features/shop/orders/order_page.dart';
import 'package:ankitmart/features/shop/orders/tracking/tracking_controller.dart';
import 'package:ankitmart/features/shop/orders/tracking/tracking_page.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/orders.dart';
import '../../helpers.dart';

Map<String, Object?> _tracking({bool sharing = true, Duration age = Duration.zero}) => {
  'sharing': sharing,
  'location': sharing ? {'lat': 18.95, 'lng': 72.82} : null,
  'updatedAt': sharing ? DateTime.now().subtract(age).toUtc().toIso8601String() : null,
  'destination': {'lat': 18.94, 'lng': 72.83},
};

void main() {
  int asked(FakeApi api) => api.sent('GET /orders/o1/tracking').length;

  test('says how old the position is', () {
    expect(ageText(const Duration(seconds: 2)), 'Updated just now');
    expect(ageText(const Duration(seconds: 20)), 'Updated 20 seconds ago');
    expect(ageText(const Duration(minutes: 1, seconds: 5)), 'Updated 1 minute ago');
    expect(ageText(const Duration(minutes: 3)), 'Updated 3 minutes ago');
    expect(isStale(const Duration(seconds: 40)), isFalse);
    expect(isStale(const Duration(minutes: 2)), isTrue);
  });

  testWidgets('waits for the location, shows it, and explains the end', (tester) async {
    final api = await start();
    api.on('GET /orders/o1/tracking', (_) => (200, _tracking(sharing: false)));
    await pumpPage(tester, const TrackingPage(id: 'o1'));
    await settle(tester);
    expect(find.text('No location right now'), findsOneWidget);
    expect(find.textContaining('if the delivery person shares their location'), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);

    api.on(
      'GET /orders/o1/tracking',
      (_) => (200, _tracking(age: const Duration(minutes: 2, seconds: 10))),
    );
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(find.byType(DeliveryMap), findsOneWidget);
    expect(find.textContaining('Updated 2 minutes ago'), findsOneWidget);
    expect(find.textContaining('weak signal'), findsOneWidget);
    expect(find.text('They may stop at other addresses first.'), findsOneWidget);
    expect(find.text('© OpenStreetMap contributors'), findsOneWidget);

    api
      ..on('GET /orders/o1/tracking', (_) => refused('INVALID_STATE', 'Not now'))
      ..on('GET /orders/o1', (_) => (200, orderJson(status: 'delivered')));
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(find.text('Your order was delivered'), findsOneWidget);
    final before = asked(api);
    await tester.pump(const Duration(minutes: 2));
    expect(asked(api), before, reason: 'nothing left to follow');
    await closePage(tester);
  });

  testWidgets('stops asking when the page is closed', (tester) async {
    final api = await start();
    api.on('GET /orders/o1/tracking', (_) => (200, _tracking()));
    await pumpPage(tester, const TrackingPage(id: 'o1'));
    await settle(tester);
    await tester.pump(const Duration(seconds: 20));
    expect(asked(api), 2);
    await closePage(tester);
    await tester.pump(const Duration(minutes: 2));
    expect(asked(api), 2);
  });

  testWidgets('without a position the card promises no map, until one is shared', (tester) async {
    final api = await start();
    api
      ..on('GET /orders/o1/tracking', (_) => (200, _tracking(sharing: false)))
      ..on('GET /orders/o1', (_) => (200, orderJson(status: 'out_for_delivery')));
    await pumpPage(tester, const OrderPage(id: 'o1'));
    await settle(tester);
    expect(
      find.text('The map shows here if the delivery person shares their location.'),
      findsOneWidget,
    );
    await tester.tap(find.text('Your order is on its way'));
    await settle(tester);
    expect(find.byType(TrackingPage), findsNothing);

    api.on('GET /orders/o1/tracking', (_) => (200, _tracking()));
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(find.byType(DeliveryMap), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('is offered only while the order is out for delivery', (tester) async {
    final api = await start();
    api
      ..on('GET /orders/o1/tracking', (_) => (200, _tracking()))
      ..on('GET /orders/o1', (_) => (200, orderJson(status: 'packed')));
    await pumpPage(tester, const OrderPage(id: 'o1'));
    await settle(tester);
    expect(find.text('Your order is on its way'), findsNothing);
    expect(asked(api), 0);

    api.on('GET /orders/o1', (_) => (200, orderJson(status: 'out_for_delivery')));
    await tester.pump(const Duration(seconds: 30));
    await settle(tester);
    expect(find.text('Your order is on its way'), findsOneWidget);

    // Only the page on screen asks: with the big map open, the small one waits.
    await tester.tap(find.text('Your order is on its way'));
    await settle(tester);
    expect(find.byType(TrackingPage), findsOneWidget);
    final before = asked(api);
    await tester.pump(const Duration(seconds: 20));
    expect(asked(api) - before, 1);
    await closePage(tester);
  });
}
