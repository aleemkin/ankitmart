import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/features/admin/admin_home.dart';
import 'package:ankitmart/features/admin/order/admin_order_page.dart';
import 'package:ankitmart/features/admin/deliveries/delivery_card.dart';
import 'package:ankitmart/features/admin/login/admin_login_page.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

import '../fakes/admin.dart';
import '../helpers.dart';

void main() {
  late FakeServer server;
  late FakeLocation location;
  late Map<String, Map<String, dynamic>> orders;

  /// A small copy of the API's rules for orders.
  Answer api(RequestOptions request) {
    final path = request.path;
    if (path == '/admin/deliveries/today') {
      final open = orders.values.where((o) => !{'delivered', 'cancelled'}.contains(o['status']));
      return (status: 200, body: {'items': open.toList()});
    }
    if (path == '/admin/orders') {
      return (
        status: 200,
        body: {'items': <Object>[], 'page': 1, 'pageSize': 20, 'total': 0, 'hasMore': false},
      );
    }
    final parts = path.split('/');
    if (parts.length < 4 || parts[2] != 'orders') return (status: 200, body: {'ok': true});
    final order = orders[parts[3]]!;
    if (parts.length == 4) return (status: 200, body: order);
    final body = (server.requests.last.body as Map<String, dynamic>?) ?? {};
    if (parts[4] == 'status') order['status'] = body['status'];
    if (parts[4] == 'deliver') {
      order['status'] = 'delivered';
      if (body['collectedVia'] != null) {
        order['payment'] = {'method': 'cod', 'status': 'collected', ...body};
      }
    }
    return (status: 200, body: order);
  }

  Future<void> open(WidgetTester tester, Widget page, {double textScale = 1, Size? size}) async {
    tester.platformDispatcher.textScaleFactorTestValue = textScale;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await pumpPage(tester, page, size: size ?? const Size(400, 850));
    await wait(tester);
    addTearDown(() => tester.pumpWidget(const SizedBox()));
  }

  setUp(() async {
    (:server, :location) = await startAdmin();
    orders = {'o1': orderJson()};
    server.answer = api;
  });

  testWidgets('lists the nearest order first, then moves one through its steps', (tester) async {
    orders = {
      'far': orderJson(id: 'far', name: 'Far Away', pin: (19.5, 72.8)),
      'near': orderJson(id: 'near', name: 'Near By', pin: (19.01, 72.8), express: true),
    };
    location.at = const LatLng(19, 72.8);
    await open(tester, const AdminHome());
    final cards = tester.widgetList<DeliveryCard>(find.byType(DeliveryCard)).toList();
    expect(cards.first.order.id, 'near');
    expect(find.text('Nearest first'), findsOneWidget);
    expect(find.text('To deliver'), findsOneWidget);
    expect(cards.first.number, 1);
    expect(find.text('Express, today'), findsOneWidget);

    await tester.tap(find.text('Confirm order').first);
    await wait(tester);
    expect(server.sent('PATCH', '/admin/orders/near/status'), [
      {'status': 'confirmed'},
    ]);
    // A quick second tap must not mark it packed as well.
    await tester.tap(find.text('Mark packed'));
    await tester.pump(const Duration(milliseconds: 200));
    expect(server.sent('PATCH', '/admin/orders/near/status'), hasLength(1));
    await tester.pump(const Duration(seconds: 1));
    await tester.tap(find.text('Mark packed'));
    await wait(tester);
    expect(server.sent('PATCH', '/admin/orders/near/status'), hasLength(2));
  });

  testWidgets('asks how the money was collected, and shows the order under Done', (tester) async {
    orders = {'o1': orderJson(status: 'out_for_delivery')};
    await open(tester, const AdminHome());
    await tester.tap(find.text('Mark delivered'));
    await wait(tester);
    expect(find.textContaining('How was ₹350 collected?'), findsOneWidget);
    // There's no way to deliver it without saying how: only the card behind has that button.
    expect(find.text('Mark delivered'), findsOneWidget);
    await tester.tap(find.text('Cash'));
    await wait(tester);
    expect(server.sent('POST', '/admin/orders/o1/deliver'), [
      {'collectedVia': 'cash'},
    ]);
    expect(find.text('All done for today'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey(AdminTab.done)));
    await wait(tester);
    expect(find.text('Delivered'), findsOneWidget);
    expect(find.text('Cash collected'), findsOneWidget);
    expect(find.byType(DeliveryCard), findsOneWidget);
  });

  testWidgets('a UTR that is not checked yet can wait until after the delivery', (tester) async {
    orders = {
      'o1': orderJson(
        status: 'out_for_delivery',
        payment: {'method': 'upi', 'status': 'submitted', 'utr': '123456789012'},
      ),
    };
    await open(tester, const AdminHome());
    await tester.tap(find.text('Mark delivered'));
    await wait(tester);
    expect(find.textContaining('UTR 123456789012'), findsWidgets);
    expect(find.text('Cash'), findsOneWidget);
    await tester.tap(find.text('Mark delivered').last);
    await wait(tester);
    expect(server.sent('POST', '/admin/orders/o1/deliver'), [<String, dynamic>{}]);
  });

  testWidgets('a failed delivery stays open and says why', (tester) async {
    orders = {'o1': orderJson(status: 'out_for_delivery')};
    await open(tester, const AdminHome());
    await tester.tap(find.text('Mark delivered'));
    await wait(tester);
    server.answer = offline;
    await tester.tap(find.text('Cash'));
    await wait(tester);
    expect(find.textContaining("Can't reach AnkitMart"), findsOneWidget);
    expect(find.text('Cash'), findsOneWidget);
  });

  testWidgets('cancelling needs a reason', (tester) async {
    await open(tester, const AdminOrderPage(id: 'o1'));
    await tester.scrollUntilVisible(
      find.text('Cancel order'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.text('Cancel order'));
    await wait(tester);
    await tester.tap(find.text('Cancel order').last);
    await wait(tester);
    expect(server.sent('PATCH', '/admin/orders/o1/status'), isEmpty);
    await tester.enterText(find.byType(TextField), ' Out of rice ');
    await tester.pump();
    await tester.tap(find.text('Cancel order').last);
    await wait(tester);
    expect(server.sent('PATCH', '/admin/orders/o1/status'), [
      {'status': 'cancelled', 'reason': 'Out of rice'},
    ]);
  });

  testWidgets('a cancelled order with an unchecked UTR shows the check and the refund', (
    tester,
  ) async {
    orders = {
      'o1': orderJson(
        status: 'cancelled',
        payment: {
          'method': 'upi',
          'status': 'submitted',
          'utr': '123456789012',
          'refund': {'status': 'pending'},
        },
      ),
    };
    await open(tester, const AdminOrderPage(id: 'o1'));
    expect(find.text('Money received'), findsOneWidget);
    expect(find.text('Not received'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Mark refund sent'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.textContaining('Check the payment above first.'), findsOneWidget);
    expect(find.text('Confirm order'), findsNothing);
  });

  testWidgets('stops sharing before it logs out', (tester) async {
    await open(tester, const AdminHome());
    server.answer = (request) => request.path == '/admin/location' && request.method == 'POST'
        ? (status: 200, body: {'keepSharing': true})
        : api(request);
    await tester.tap(find.text('Start delivery'));
    await wait(tester);
    location.moveTo(19, 72.8);
    await wait(tester);
    expect(find.text('Sharing your location'), findsOneWidget);
    await tester.tap(find.byTooltip('Log out'));
    await wait(tester);
    await tester.tap(find.text('Log out'));
    await wait(tester);
    final calls = [for (final r in server.requests) '${r.method} ${r.path}'];
    expect(
      calls.indexOf('DELETE /admin/location'),
      allOf(isNonNegative, lessThan(calls.indexOf('POST /admin/auth/logout'))),
    );
    expect(adminApi.session.loggedIn.value, isFalse);
  });

  testWidgets('fits a small phone with large text', (tester) async {
    orders = {
      'o1': orderJson(status: 'out_for_delivery', express: true),
      'o2': orderJson(
        id: 'o2',
        date: '2026-12-18',
        payment: {'method': 'upi', 'status': 'pending'},
      ),
    };
    server.answer = (request) => request.path == '/admin/location'
        ? (status: 200, body: {'keepSharing': true, 'ok': true})
        : api(request);
    location.at = const LatLng(19, 72.8);
    const small = Size(360, 640);
    await open(tester, const AdminHome(), textScale: 1.3, size: small);
    await tester.tap(find.text('Start delivery'));
    await wait(tester);
    location.moveTo(19, 72.8);
    await wait(tester);
    expect(find.text('Stop'), findsOneWidget);
    await open(tester, const AdminOrderPage(id: 'o1'), textScale: 1.3, size: small);
    expect(find.text('Stop'), findsOneWidget); // the sharing shows on every admin page
    await tester.tap(find.text('Stop'));
    await wait(tester);
    await tester.drag(find.byType(Scrollable).first, const Offset(0, -600));
    await wait(tester);
    await open(tester, const AdminLoginPage(), textScale: 1.3, size: small);
    expect(tester.takeException(), isNull);
  });

  testWidgets('the login asks for both fields and shows what the API says', (tester) async {
    await adminApi.session.clear();
    await open(tester, const AdminLoginPage());
    await tester.tap(find.text('Log in'));
    await wait(tester);
    expect(find.text('Enter your username and password'), findsOneWidget);

    server.answer = (_) => refusal(401, 'UNAUTHORIZED', 'Wrong username or password');
    await tester.enterText(find.byType(TextField).first, ' admin ');
    await tester.enterText(find.byType(TextField).last, 'secret');
    await tester.tap(find.text('Log in'));
    await wait(tester);
    expect(find.text('Wrong username or password'), findsOneWidget);
    expect(server.sent('POST', '/admin/auth/login'), [
      {'username': 'admin', 'password': 'secret', 'client': 'app'},
    ]);
  });
}

/// Lets answers arrive and sheets open; endless animations rule out pumpAndSettle.
Future<void> wait(WidgetTester tester) async {
  for (var i = 0; i < 12; i++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}
