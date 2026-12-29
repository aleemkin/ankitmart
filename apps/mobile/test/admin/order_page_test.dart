import 'package:ankitmart/features/admin/order/admin_order_page.dart';
import 'package:ankitmart/features/admin/deliveries/order_text.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fakes/admin.dart';
import 'shop.dart';

void main() {
  late AdminShop shop;

  setUp(() async => shop = await AdminShop.start());

  Future<void> openOrder(WidgetTester tester, Map<String, dynamic> order) async {
    shop.orders = {'o1': order};
    // High enough for the whole order.
    await shop.open(tester, const AdminOrderPage(id: 'o1'), size: const Size(400, 1600));
  }

  testWidgets('says so when the order could not be loaded again', (tester) async {
    await openOrder(tester, orderJson());
    const stale = "Couldn't refresh. This may be out of date.";
    expect(find.text(stale), findsNothing);
    shop.server.answer = offline;
    await tester.pump(const Duration(seconds: 31));
    await wait(tester);
    expect(find.text(stale), findsOneWidget);
    expect(find.text('Collect ₹350'), findsOneWidget);
  });

  testWidgets('always shows the UTR', (tester) async {
    for (final (status, payment) in [
      ('packed', upi('submitted', utr: '123456789012')),
      ('packed', upi('rejected', utr: '123456789012')),
      ('cancelled', upi('verified', utr: '123456789012', refund: 'pending')),
    ]) {
      await openOrder(tester, orderJson(status: status, payment: payment));
      expect(find.widgetWithText(SelectableText, '123456789012'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
    }
  });

  testWidgets('a payment found later can still be marked, and is then refunded', (tester) async {
    await openOrder(
      tester,
      orderJson(
        status: 'cancelled',
        payment: upi('rejected', utr: '123456789012'),
      ),
    );
    expect(find.text('Mark refund sent'), findsNothing);
    await tester.tap(find.text('I found the payment'));
    await wait(tester);
    expect(find.text('Did ₹350 reach you after all?'), findsOneWidget);
    expect(find.textContaining('It then has to be refunded'), findsOneWidget);
    await tester.tap(find.text('Yes, money received'));
    await wait(tester);
    expect(shop.server.sent('POST', '/admin/orders/o1/payment/verify'), hasLength(1));
    expect(find.text('I found the payment'), findsNothing);
    await tester.tap(find.text('Mark refund sent'));
    await wait(tester);
    expect(find.textContaining("You can't undo this."), findsOneWidget);
    expect(find.textContaining("Don't write the customer's name"), findsOneWidget);
  });

  testWidgets('the hint under the cancel reason is whole with very large text', (tester) async {
    for (final width in [320.0, 360.0]) {
      shop.orders = {'o1': orderJson()};
      await shop.open(
        tester,
        const AdminOrderPage(id: 'o1'),
        size: Size(width, 3000),
        textScale: 2,
      );
      await tester.tap(find.text('Cancel order'));
      await wait(tester);
      final hint = tester.renderObject<RenderParagraph>(
        find.descendant(of: find.byType(TextField), matching: find.text(staysWithOrder)),
      );
      expect(hint.didExceedMaxLines, isFalse);
      await tester.pumpWidget(const SizedBox());
    }
  });

  testWidgets('"not received" no longer says that it is for ever', (tester) async {
    await openOrder(
      tester,
      orderJson(
        status: 'packed',
        payment: upi('submitted', utr: '123456789012'),
      ),
    );
    await tester.tap(find.text('Not received'));
    await wait(tester);
    expect(find.textContaining('you can still mark it as received'), findsOneWidget);
    expect(find.textContaining("can't undo"), findsNothing);
    expect(find.textContaining('only the app sends them a message'), findsOneWidget);
  });

  testWidgets('delivering with an unchecked UTR says where it stays', (tester) async {
    await openOrder(
      tester,
      orderJson(
        status: 'out_for_delivery',
        payment: upi('submitted', utr: '123456789012'),
      ),
    );
    await tester.tap(find.text('Mark delivered'));
    await wait(tester);
    expect(find.textContaining('it stays on Deliveries until you do'), findsOneWidget);
    expect(find.textContaining("You can't undo this."), findsOneWidget);
  });

  group('cancelling', () {
    Future<void> cancel(WidgetTester tester) async {
      await tester.tap(find.text('Cancel order'));
      await wait(tester);
      await tester.enterText(find.byType(TextField), 'Out of rice');
      await tester.pump();
      await tester.tap(find.text('Cancel order').last);
      await wait(tester);
    }

    testWidgets('says that the items can be ordered again, and who is told', (tester) async {
      await openOrder(tester, orderJson());
      await tester.tap(find.text('Cancel order'));
      await wait(tester);
      expect(find.textContaining('set its stock to 0 afterwards'), findsOneWidget);
      expect(find.textContaining('only the app sends them a message'), findsOneWidget);
      expect(find.textContaining('Stays with the order.'), findsOneWidget);
    });

    testWidgets('says when a UTR came meanwhile', (tester) async {
      await openOrder(tester, orderJson(payment: upi('pending')));
      shop.server.answer = (request) {
        if (request.method == 'PATCH') {
          shop.orders['o1']!['payment'] = upi('submitted', utr: '1', refund: 'pending');
        }
        return shop.api(request);
      };
      await cancel(tester);
      expect(
        find.text('AM-7K3F9Q cancelled. Its UPI payment of ₹350 has to be refunded.'),
        findsOneWidget,
      );
    });

    testWidgets('is plain without a payment', (tester) async {
      await openOrder(tester, orderJson());
      await cancel(tester);
      expect(find.text('AM-7K3F9Q cancelled'), findsOneWidget);
    });
  });

  testWidgets('says when the customer is blocked or gone', (tester) async {
    await openOrder(tester, orderJson(blocked: true, payment: upi('pending')));
    expect(find.text('This customer is blocked'), findsOneWidget);
    expect(find.textContaining("so they can't send a UTR"), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    await openOrder(
      tester,
      orderJson(
        status: 'delivered',
        customerId: null,
        payment: upi('rejected', utr: '1'),
      ),
    );
    expect(find.textContaining("so you can't reach them any more"), findsOneWidget);
    expect(find.text('UPI not found (₹350)'), findsOneWidget);
  });
}
