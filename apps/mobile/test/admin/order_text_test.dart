import 'package:ankitmart/features/admin/deliveries/deliveries_controller.dart';
import 'package:ankitmart/features/admin/deliveries/order_text.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

import '../fakes/admin.dart';

void main() {
  Map<String, dynamic> upi(String status, {String? utr, Map<String, dynamic>? refund}) => {
    'method': 'upi',
    'status': status,
    'utr': ?utr,
    'refund': ?refund,
  };

  test('says in a few words what to do about the money', () {
    String text(String status, Map<String, dynamic> payment) =>
        paymentSummary(anOrder(status: status, payment: payment)).text;

    expect(text('packed', {'method': 'cod', 'status': 'pending'}), 'Collect ₹350');
    expect(text('packed', upi('pending')), 'No UTR sent yet (₹350)');
    expect(text('packed', upi('submitted', utr: '123')), 'UTR to check: 123 (₹350)');
    expect(text('packed', upi('rejected', utr: '123')), 'UPI not found. Collect ₹350');
    expect(text('packed', upi('verified', utr: '123')), 'Paid by UPI (₹350)');
    expect(text('cancelled', upi('pending')), 'Nothing to collect');
    expect(
      text('cancelled', upi('submitted', utr: '123', refund: {'status': 'pending'})),
      'Check UTR 123, then refund ₹350',
    );
    expect(text('cancelled', upi('verified', utr: '123', refund: {'status': 'done'})), 'Refunded');
  });

  test('knows when a customer cannot be asked for the money, or cannot send a UTR', () {
    final gone = anOrder(
      status: 'delivered',
      payment: upi('rejected', utr: '1'),
      customerId: null,
    );
    expect(paymentSummary(gone).text, 'UPI not found (₹350)');
    expect(collectHint(anOrder(payment: upi('pending'))), contains("hasn't sent a UTR yet"));
    expect(collectHint(anOrder(payment: upi('pending'), blocked: true)), contains('is blocked'));
  });

  test('says how the customer learns of a change', () {
    expect(customerSees(anOrder(), 'it was cancelled'), contains('only the app sends them'));
    expect(customerSees(anOrder(blocked: true), 'it was cancelled'), contains("can't see"));
    expect(customerSees(anOrder(customerId: null), 'it was cancelled'), isEmpty);
  });

  test('knows the next day', () => expect(dayAfter('2026-12-31'), '2027-01-01'));

  test('says when an order is due', () {
    expect(dueText(anOrder()), 'Today, 5–7 PM');
    expect(dueText(anOrder(express: true)), 'Express, today');
    expect(dueText(anOrder(date: '2026-12-18')), 'Overdue: Fri, 18 Dec, 5–7 PM');
    expect(dueText(anOrder(date: '2026-12-18', status: 'delivered')), 'Fri, 18 Dec, 5–7 PM');
  });

  test('sorts nearest first, with orders without a pin last', () {
    final orders = [
      anOrder(id: 'none', pin: null),
      anOrder(id: 'far', pin: (19.5, 72.8)),
      anOrder(id: 'near', pin: (19.01, 72.8)),
      anOrder(id: 'near2', pin: (19.01, 72.8)),
    ];
    List<String> ids(LatLng? from) => [for (final o in nearestFirst(orders, from)) o.id];
    expect(ids(const LatLng(19, 72.8)), ['near', 'near2', 'far', 'none']);
    expect(ids(null), ['none', 'far', 'near', 'near2']);
  });
}
