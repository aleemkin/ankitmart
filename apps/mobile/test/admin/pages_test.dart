import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/features/admin/admin_home.dart';
import 'package:ankitmart/features/admin/order/admin_order_page.dart';
import 'package:ankitmart/features/admin/deliveries/delivery_card.dart';
import 'package:ankitmart/features/admin/login/admin_login_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

import '../fakes/admin.dart';
import 'shop.dart';

void main() {
  late AdminShop shop;

  setUp(() async => shop = await AdminShop.start());

  testWidgets('lists the nearest order first, then moves one through its steps', (tester) async {
    shop.orders = {
      'far': orderJson(id: 'far', name: 'Far Away', pin: (19.5, 72.8)),
      'near': orderJson(id: 'near', name: 'Near By', pin: (19.01, 72.8), express: true),
    };
    shop.location.at = const LatLng(19, 72.8);
    await shop.open(tester, const AdminHome());
    final cards = tester.widgetList<DeliveryCard>(find.byType(DeliveryCard)).toList();
    expect(cards.first.order.id, 'near');
    expect(find.text('Nearest first'), findsOneWidget);
    expect(find.text('To deliver'), findsOneWidget);
    expect(cards.first.number, 1);
    expect(find.text('Express, today'), findsOneWidget);

    await tester.tap(find.text('Confirm order').first);
    await wait(tester);
    expect(shop.server.sent('PATCH', '/admin/orders/near/status'), [
      {'status': 'confirmed'},
    ]);
    // A quick second tap must not mark it packed as well.
    await tester.tap(find.text('Mark packed'));
    await tester.pump(const Duration(milliseconds: 200));
    expect(shop.server.sent('PATCH', '/admin/orders/near/status'), hasLength(1));
    await tester.pump(const Duration(seconds: 1));
    await tester.tap(find.text('Mark packed'));
    await wait(tester);
    expect(shop.server.sent('PATCH', '/admin/orders/near/status'), hasLength(2));
  });

  testWidgets('asks how the money was collected, and shows the order under Done', (tester) async {
    shop.orders = {'o1': orderJson(status: 'out_for_delivery')};
    await shop.open(tester, const AdminHome());
    await tester.tap(find.text('Mark delivered'));
    await wait(tester);
    expect(find.textContaining('How was ₹350 collected?'), findsOneWidget);
    // There's no way to deliver it without saying how: only the card behind has that button.
    expect(find.text('Mark delivered'), findsOneWidget);
    await tester.tap(find.text('Cash'));
    await wait(tester);
    expect(shop.server.sent('POST', '/admin/orders/o1/deliver'), [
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
    shop.orders = {
      'o1': orderJson(
        status: 'out_for_delivery',
        payment: {'method': 'upi', 'status': 'submitted', 'utr': '123456789012'},
      ),
    };
    await shop.open(tester, const AdminHome());
    await tester.tap(find.text('Mark delivered'));
    await wait(tester);
    expect(find.textContaining('UTR 123456789012'), findsWidgets);
    expect(find.text('Cash'), findsOneWidget);
    await tester.tap(find.text('Mark delivered').last);
    await wait(tester);
    expect(shop.server.sent('POST', '/admin/orders/o1/deliver'), [<String, dynamic>{}]);
  });

  testWidgets('a failed delivery stays open and says why', (tester) async {
    shop.orders = {'o1': orderJson(status: 'out_for_delivery')};
    await shop.open(tester, const AdminHome());
    await tester.tap(find.text('Mark delivered'));
    await wait(tester);
    shop.server.answer = offline;
    await tester.tap(find.text('Cash'));
    await wait(tester);
    await tester.pump(const Duration(seconds: 1));
    expect(find.textContaining("We couldn't confirm that it was saved"), findsOneWidget);
    expect(find.text('Cash'), findsOneWidget);
  });

  testWidgets('cancelling needs a reason', (tester) async {
    await shop.open(tester, const AdminOrderPage(id: 'o1'));
    await tester.scrollUntilVisible(
      find.text('Cancel order'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.text('Cancel order'));
    await wait(tester);
    await tester.tap(find.text('Cancel order').last);
    await wait(tester);
    expect(shop.server.sent('PATCH', '/admin/orders/o1/status'), isEmpty);
    await tester.enterText(find.byType(TextField), ' Out of rice ');
    await tester.pump();
    await tester.tap(find.text('Cancel order').last);
    await wait(tester);
    expect(shop.server.sent('PATCH', '/admin/orders/o1/status'), [
      {'status': 'cancelled', 'reason': 'Out of rice'},
    ]);
  });

  testWidgets('a cancelled order with an unchecked UTR shows the check and the refund', (
    tester,
  ) async {
    shop.orders = {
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
    await shop.open(tester, const AdminOrderPage(id: 'o1'));
    expect(find.text('Money received'), findsOneWidget);
    expect(find.text('Not received'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Mark refund sent'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.textContaining('Check the payment above first.'), findsOneWidget);
    await tester.tap(find.text('Mark refund sent'));
    await wait(tester);
    expect(find.textContaining("You can't undo this."), findsOneWidget);
    expect(find.textContaining("Don't write the customer's name"), findsOneWidget);
    expect(find.text('Confirm order'), findsNothing);
  });

  testWidgets('stops sharing before it logs out', (tester) async {
    shop.orders = {'o1': orderJson(status: 'out_for_delivery')};
    await shop.open(tester, const AdminHome());
    shop.server.answer = (request) => request.path == '/admin/location' && request.method == 'POST'
        ? (status: 200, body: {'keepSharing': true})
        : shop.api(request);
    await tester.tap(find.text('Start delivery'));
    await wait(tester);
    shop.location.moveTo(19, 72.8);
    await wait(tester);
    expect(find.text('Sharing your location'), findsOneWidget);
    await tester.tap(find.byTooltip('Log out'));
    await wait(tester);
    await tester.tap(find.text('Log out'));
    await wait(tester);
    final calls = [for (final r in shop.server.requests) '${r.method} ${r.path}'];
    expect(
      calls.indexOf('DELETE /admin/location'),
      allOf(isNonNegative, lessThan(calls.indexOf('POST /admin/auth/logout'))),
    );
    expect(adminApi.session.loggedIn.value, isFalse);
  });

  testWidgets('fits a small phone with large text', (tester) async {
    shop.orders = {
      'o1': orderJson(status: 'out_for_delivery', express: true),
      'o2': orderJson(
        id: 'o2',
        date: '2026-12-18',
        payment: {'method': 'upi', 'status': 'pending'},
      ),
    };
    shop.server.answer = (request) => request.path == '/admin/location'
        ? (status: 200, body: {'keepSharing': true, 'ok': true})
        : shop.api(request);
    shop.location.at = const LatLng(19, 72.8);
    const small = Size(360, 640);
    await shop.open(tester, const AdminHome(), textScale: 1.3, size: small);
    await tester.tap(find.text('Start delivery'));
    await wait(tester);
    shop.location.moveTo(19, 72.8);
    await wait(tester);
    expect(find.text('Stop'), findsOneWidget);
    await shop.open(tester, const AdminOrderPage(id: 'o1'), textScale: 1.3, size: small);
    expect(find.text('Stop'), findsOneWidget); // the sharing shows on every admin page
    await tester.tap(find.text('Stop'));
    await wait(tester);
    await tester.drag(find.byType(Scrollable).first, const Offset(0, -600));
    await wait(tester);
    await shop.open(tester, const AdminLoginPage(), textScale: 1.3, size: small);
    expect(tester.takeException(), isNull);
  });

  testWidgets('the login asks for both fields and shows what the API says', (tester) async {
    await adminApi.session.clear();
    await shop.open(tester, const AdminLoginPage());
    await tester.tap(find.text('Log in'));
    await wait(tester);
    expect(find.text('Enter your username and password'), findsOneWidget);

    shop.server.answer = (_) => refusal(401, 'UNAUTHORIZED', 'Wrong username or password');
    await tester.enterText(find.byType(TextField).first, ' admin ');
    await tester.enterText(find.byType(TextField).last, 'secret');
    await tester.tap(find.text('Log in'));
    await wait(tester);
    expect(find.text('Wrong username or password'), findsOneWidget);
    expect(shop.server.sent('POST', '/admin/auth/login'), [
      {'username': 'admin', 'password': 'secret', 'client': 'app'},
    ]);
  });
}
