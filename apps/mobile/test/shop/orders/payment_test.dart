import 'package:ankitmart/core/device/push.dart';
import 'package:ankitmart/features/shop/orders/order_page.dart';
import 'package:ankitmart/features/shop/orders/payment/utr_form.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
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
    expect(
      find.text(
        'Pay from another phone to the UPI ID below, then send us the UTR number.',
        findRichText: true,
      ),
      findsOneWidget,
    );
    await closePage(tester);
  });

  testWidgets('without a UPI app it offers paying at the door only once it is on its way', (
    tester,
  ) async {
    final api = await start();
    api
      ..on('GET /orders/o1/tracking', (_) => refused('INTERNAL', 'Down', 500))
      ..on(
        'GET /orders/o1',
        (_) => (200, orderJson(status: 'out_for_delivery', payment: _upi, upiLink: _link)),
      );
    await pumpPage(tester, const OrderPage(id: 'o1'), size: tall);
    await settle(tester);
    await tester.tap(find.text('Pay with a UPI app'));
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 100)));
    await settle(tester);
    expect(find.textContaining('Or pay when your order arrives.'), findsOneWidget);
    expect(find.textContaining('the shop may cancel'), findsNothing);
    await closePage(tester);
  });

  testWidgets('the UPI ID is there to pay from another phone', (tester) async {
    String? copied;
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (
      call,
    ) async {
      if (call.method == 'Clipboard.setData') copied = (call.arguments as Map)['text'] as String;
      return null;
    });
    // The settings say shop@okaxis: the link of the order counts, as for the button.
    await open(tester, orderJson(payment: _upi, upiLink: 'upi://pay?pa=new%40okaxis&am=200.00'));
    expect(find.text('Or pay ₹200 to this UPI ID from any phone:'), findsOneWidget);
    expect(find.text('new@okaxis'), findsOneWidget);
    expect(find.text('shop@okaxis'), findsNothing);
    expect(find.textContaining('or the shop may cancel the order'), findsOneWidget);
    await tester.tap(find.text('Copy'));
    await settle(tester);
    expect(copied, 'new@okaxis');
    await closePage(tester);
  });

  Future<void> sendUtr(WidgetTester tester) async {
    await tester.enterText(find.byType(TextField), '123456789012');
    await tester.tap(find.text('Send UTR number'));
    await settle(tester);
    await tester.tap(find.text('Yes, send it'));
    await settle(tester);
  }

  testWidgets('a UTR refused because the order was paid at the door says so', (tester) async {
    final api = await open(tester, orderJson(payment: _upi, upiLink: _link));
    const why = 'This order was already paid when it was delivered.';
    api.on('POST /orders/o1/payment', (_) {
      final paid = {'method': 'upi', 'status': 'collected', 'collectedVia': 'cash'};
      api.on('GET /orders/o1', (_) => (200, orderJson(status: 'delivered', payment: paid)));
      return refused('INVALID_STATE', why);
    });
    await sendUtr(tester);
    expect(find.byType(UtrForm), findsNothing);
    final message = find.descendant(of: find.byType(SnackBar), matching: find.text(why));
    expect(message, findsOneWidget);
    expect(find.widgetWithText(SnackBarAction, 'Call the shop'), findsOneWidget);
    await tester.pump(const Duration(seconds: 10));
    await settle(tester);
    expect(message, findsOneWidget, reason: "it's about money, so it stays longer");
    await tester.pump(const Duration(seconds: 11));
    await settle(tester);
    expect(message, findsNothing);
    // Nothing else on the page says it.
    expect(find.text(why), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('without the UPI ID of the shop, who has paid can still send the UTR', (
    tester,
  ) async {
    const text = "Send us the UTR number, and we'll check your payment.";
    final api = await open(tester, orderJson(payment: _upi));
    expect(find.text('Already paid?'), findsOneWidget);
    expect(find.text(text), findsOneWidget);
    expect(find.text('Pay with a UPI app'), findsNothing);
    api.on('POST /orders/o1/payment', (body) {
      final sent = orderJson(payment: {..._upi, 'status': 'submitted', 'utr': body['utr']});
      api.on('GET /orders/o1', (_) => (200, sent));
      return (200, sent);
    });
    await sendUtr(tester);
    expect(api.sent('POST /orders/o1/payment'), hasLength(1));
    expect(find.text('Already paid?'), findsNothing);
    await closePage(tester);
  });

  testWidgets('a UTR that arrived without an answer counts as sent', (tester) async {
    final api = await open(tester, orderJson(payment: _upi, upiLink: _link));
    api.on('POST /orders/o1/payment', (body) {
      final sent = orderJson(payment: {..._upi, 'status': 'submitted', 'utr': body['utr']});
      api.on('GET /orders/o1', (_) => (200, sent));
      return noAnswer;
    });
    await sendUtr(tester);
    expect(find.text("Thank you! We'll check your payment shortly."), findsOneWidget);
    expect(find.textContaining("Can't reach"), findsNothing);
    await closePage(tester);
  });

  testWidgets('the shop cancels while the UTR is being confirmed: it is still sent', (
    tester,
  ) async {
    final api = await open(tester, orderJson(payment: _upi, upiLink: _link));
    await tester.enterText(find.byType(TextField), '123456789012');
    await tester.tap(find.text('Send UTR number'));
    await settle(tester);
    api.on('GET /orders/o1', (_) => (200, orderJson(status: 'cancelled', payment: _upi)));
    Push.to.received.value++;
    await settle(tester);
    expect(find.text('Already paid?', skipOffstage: false), findsOneWidget);

    api.on('POST /orders/o1/payment', (_) => refused('UTR_ALREADY_USED', 'Used already.'));
    await tester.tap(find.text('Yes, send it'));
    await settle(tester);
    expect(find.text('Used already.'), findsOneWidget);
    expect(find.text('123456789012'), findsOneWidget, reason: 'what was typed stays');
    expect(find.text('Pay with a UPI app'), findsNothing);

    api.on('POST /orders/o1/payment', (body) {
      final sent = {
        ..._upi,
        'status': 'submitted',
        'utr': body['utr'],
        'refund': {'status': 'pending'},
      };
      api.on('GET /orders/o1', (_) => (200, orderJson(status: 'cancelled', payment: sent)));
      return (200, orderJson(status: 'cancelled', payment: sent));
    });
    await sendUtr(tester);
    expect(find.byType(UtrForm), findsNothing);
    expect(find.textContaining("Once we find it, we'll send ₹200 back"), findsOneWidget);
    await closePage(tester);
  });

  testWidgets('paid at the door after sending a UTR: says how to get the first payment back', (
    tester,
  ) async {
    await open(
      tester,
      orderJson(
        status: 'delivered',
        payment: {
          'method': 'upi',
          'status': 'collected',
          'collectedVia': 'cash',
          'utr': '123456789012',
        },
      ),
    );
    expect(find.textContaining('You had also sent us the UTR number 123456789012'), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);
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

  testWidgets('a rejected payment asks to call, with one call button', (tester) async {
    await open(
      tester,
      orderJson(payment: {'method': 'upi', 'status': 'rejected', 'utr': '123456789012'}),
    );
    expect(find.textContaining('or pay when your order is delivered'), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);
    await closePage(tester);
  });
}
