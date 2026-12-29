import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fakes/admin.dart';
import '../helpers.dart';

/// A small copy of the API's rules for orders, and the phone of the admin who uses it.
class AdminShop {
  AdminShop(this.server, this.location) {
    server.answer = api;
  }

  static Future<AdminShop> start() async {
    final (:server, :location) = await startAdmin();
    return AdminShop(server, location);
  }

  final FakeServer server;
  final FakeLocation location;
  Map<String, Map<String, dynamic>> orders = {'o1': orderJson()};
  int tomorrow = 0;

  Iterable<Map<String, dynamic>> _where(
    bool Function(String status, Map<String, dynamic> payment) test,
  ) =>
      orders.values.where((o) => test(o['status'] as String, o['payment'] as Map<String, dynamic>));

  Answer api(RequestOptions request) {
    final path = request.path;
    Answer list(Iterable<Object> items) => (
      status: 200,
      body: {
        'items': items.toList(),
        'tomorrow': tomorrow,
        'page': 1,
        'pageSize': 20,
        'total': items.length,
        'hasMore': false,
      },
    );
    switch (path) {
      case '/admin/deliveries/today':
        return list(_where((status, _) => !{'delivered', 'cancelled'}.contains(status)));
      case '/admin/refunds':
        return list(_where((_, payment) => (payment['refund'] as Map?)?['status'] == 'pending'));
      case '/admin/payments/unsettled':
        return list(
          _where(
            (status, payment) =>
                status == 'delivered' && {'submitted', 'rejected'}.contains(payment['status']),
          ),
        );
      case '/admin/orders':
        final status = request.queryParameters['status'];
        return list(_where((s, _) => s == '$status'));
      case '/admin/location':
        return (status: 200, body: {'ok': true, 'keepSharing': true});
    }
    final parts = path.split('/');
    if (parts.length < 4 || parts[2] != 'orders') return (status: 200, body: {'ok': true});
    final order = orders[parts[3]]!;
    if (parts.length == 4) return (status: 200, body: order);
    final body = (server.requests.last.body as Map<String, dynamic>?) ?? {};
    final payment = order['payment'] as Map<String, dynamic>;
    switch (parts.skip(4).join('/')) {
      case 'status':
        order['status'] = body['status'];
      case 'deliver':
        order['status'] = 'delivered';
        if (body['collectedVia'] != null) {
          order['payment'] = {'method': 'cod', 'status': 'collected', ...body};
        }
      case 'payment/verify':
        order['payment'] = {
          ...payment,
          'status': 'verified',
          if (order['status'] == 'cancelled') 'refund': {'status': 'pending'},
        };
    }
    return (status: 200, body: order);
  }

  /// Answers [path] differently, and everything else as before.
  void answer(String path, Answer Function(RequestOptions request) different) =>
      server.answer = (request) => request.path == path ? different(request) : api(request);

  Future<void> open(WidgetTester tester, Widget page, {double textScale = 1, Size? size}) async {
    tester.platformDispatcher.textScaleFactorTestValue = textScale;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await pumpPage(tester, page, size: size ?? const Size(400, 850));
    await wait(tester);
    addTearDown(() => tester.pumpWidget(const SizedBox()));
  }
}

/// Lets answers arrive and sheets open; endless animations rule out pumpAndSettle.
Future<void> wait(WidgetTester tester) async {
  for (var i = 0; i < 12; i++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}

/// A UPI payment as the API sends it.
Map<String, dynamic> upi(String status, {String? utr, String? refund}) => {
  'method': 'upi',
  'status': status,
  'utr': ?utr,
  if (refund != null) 'refund': {'status': refund},
};
