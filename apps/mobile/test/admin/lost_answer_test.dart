import 'package:ankitmart/features/admin/order/admin_order_page.dart';
import 'package:ankitmart/features/admin/deliveries/order_text.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fakes/admin.dart';
import 'shop.dart';

void main() {
  late AdminShop shop;

  setUp(() async => shop = await AdminShop.start());

  Future<void> openOrder(WidgetTester tester, Map<String, dynamic> order) async {
    shop.orders = {'o1': order};
    await shop.open(tester, const AdminOrderPage(id: 'o1'), size: const Size(400, 1600));
  }

  testWidgets('a step whose answer got lost counts as done', (tester) async {
    await openOrder(tester, orderJson(status: 'confirmed'));
    shop.server.answer = (request) {
      final answer = shop.api(request);
      return request.method == 'PATCH' ? offline(request) : answer;
    };
    await tester.tap(find.text('Mark packed'));
    await wait(tester);
    expect(find.textContaining(': packed'), findsOneWidget);
    expect(find.textContaining("Can't reach AnkitMart"), findsNothing);
    expect(shop.server.sent('PATCH', '/admin/orders/o1/status'), hasLength(1));
  });

  testWidgets('a step that cannot be confirmed says to look at the order first', (tester) async {
    await openOrder(tester, orderJson(status: 'confirmed'));
    shop.server.answer = offline;
    await tester.tap(find.text('Mark packed'));
    await wait(tester);
    await tester.pump(const Duration(seconds: 1));
    expect(find.textContaining('look at the order before you tap again'), findsOneWidget);
  });

  testWidgets('the refund of a deleted customer does not say to call them', (tester) async {
    await openOrder(
      tester,
      orderJson(
        status: 'cancelled',
        payment: upi('verified', utr: '123456789012', refund: 'pending'),
        customerId: null,
      ),
    );
    expect(find.text(refundToDeleted), findsOneWidget);
    expect(find.text(refundTo), findsNothing);
    await tester.tap(find.text('Mark refund sent'));
    await wait(tester);
    expect(find.textContaining('The customer sees this note'), findsNothing);
  });
}
