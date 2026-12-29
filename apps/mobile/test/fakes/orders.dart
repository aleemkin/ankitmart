import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers.dart';

typedef Answer = FutureOr<(int, Object)> Function(Map<String, dynamic> body);

/// An API that answers by script and remembers what it was asked, so tests can check what was sent
/// and answer the same request differently each time.
class FakeApi implements HttpClientAdapter {
  FakeApi() {
    shopApi.dio.httpClientAdapter = this;
    on('GET /settings/public', (_) => (200, settings));
    on('GET /me', (_) => (200, meJson));
    on('GET /pincodes', (_) => (200, {'items': <Object>[]}));
  }

  final settings = <String, Object>{...settingsJson};
  final _answers = <String, Answer>{};
  final calls = <(String, Map<String, dynamic>)>[];

  void on(String route, Answer answer) => _answers[route] = answer;

  /// The bodies sent to one route.
  List<Map<String, dynamic>> sent(String route) => [
    for (final (name, body) in calls)
      if (name == route) body,
  ];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final route = '${options.method} ${options.path}';
    final data = options.data;
    final body = data is String && data.isNotEmpty
        ? jsonDecode(data) as Map<String, dynamic>
        : data is Map<String, dynamic>
        ? data
        : <String, dynamic>{};
    calls.add((route, body));
    final answer = _answers[route];
    if (answer == null) throw StateError('No answer for $route');
    final (status, json) = await answer(body);
    if (status == 0) {
      throw DioException.receiveTimeout(timeout: Duration.zero, requestOptions: options);
    }
    return ResponseBody.fromString(
      json is String ? json : jsonEncode(json),
      status,
      headers: {
        Headers.contentTypeHeader: [json is String ? 'text/html' : 'application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

const noAnswer = (0, '');

(int, Object) refused(String code, String message, [int status = 409]) => (
  status,
  {
    'error': {'code': code, 'message': message},
  },
);

const fort = {'location': '{"pincode":"400001","area":"Fort"}'};

/// Starts the services with a scripted API and [items] in the cart.
Future<FakeApi> start({List<CartItem> items = const [], bool loggedIn = true}) async {
  ShopShell.tab.value = ShopTab.home;
  await startTest(prefs: fort, loggedIn: loggedIn);
  for (final item in items) {
    Cart.to.add(item);
  }
  return FakeApi();
}

CartItem cartItem(String variant, {int qty = 1, int price = 9000, String name = 'Basmati Rice'}) =>
    CartItem(
      productId: 'p$variant',
      variantId: variant,
      slug: 'rice',
      name: name,
      variantLabel: '1 kg',
      price: price,
      mrp: 12000,
      image: null,
      qty: qty,
    );

/// Prices a cart as the API does. [problems] and [stock] are per variant.
(int, Object) quoteFor(
  Map<String, dynamic> body, {
  Map<String, String> problems = const {},
  Map<String, int> stock = const {},
  int price = 9000,
  List<String> blockers = const [],
}) {
  final lines = [
    for (final item in (body['items'] as List<dynamic>).cast<Map<String, dynamic>>())
      () {
        final variant = item['variantId'] as String;
        final left = stock[variant] ?? 10;
        final short = left < (item['qty'] as int) ? 'not_enough_stock' : null;
        return {
          ...item,
          'name': 'Basmati Rice',
          'variantLabel': '1 kg',
          'image': null,
          'price': price,
          'mrp': 12000,
          'stock': left,
          'problem': problems[variant] ?? short,
        };
      }(),
  ];
  final wrong = lines.any((line) => line['problem'] != null);
  final subtotal = lines
      .where((line) => line['problem'] == null)
      .fold(0, (sum, line) => sum + (line['price']! as int) * (line['qty']! as int));
  final express = body['deliveryType'] == 'express' ? 3000 : 0;
  final all = [...blockers, if (wrong) 'items_need_attention'];
  return (
    200,
    {
      'lines': lines,
      'subtotal': subtotal,
      'deliveryFee': 2000,
      'expressFee': express,
      'total': subtotal + 2000 + express,
      'minOrderValue': 10000,
      'canOrder': all.isEmpty,
      'blockers': all,
    },
  );
}

Map<String, Object?> addressJson(String id, {String pincode = '400001', bool isDefault = false}) =>
    {
      'id': id,
      'label': 'Home $id',
      'name': 'Asha Rao',
      'phone': '+919876543210',
      'line1': '12 Church Street',
      'pincode': pincode,
      'location': {'lat': 18.94, 'lng': 72.83},
      'isDefault': isDefault,
    };

const slotsJson = {
  'days': [
    {
      'date': '2026-12-24',
      'label': 'Tomorrow',
      'slots': [
        {'id': 's1', 'label': '7–9 AM'},
        {'id': 's2', 'label': '5–7 PM'},
      ],
    },
  ],
  'express': {'enabled': true, 'fee': 3000},
};

const slotDelivery = {
  'type': 'slot',
  'slot': {'date': '2999-12-24', 'label': '7–9 AM', 'startTime': '07:00'},
};
const expressDelivery = {'type': 'express'};

Map<String, Object?> orderJson({
  String id = 'o1',
  String status = 'placed',
  Map<String, Object?> payment = const {'method': 'cod', 'status': 'pending'},
  String? upiLink,
  bool? canCancel,
  List<Map<String, Object?>>? items,
  Map<String, Object?> delivery = slotDelivery,
  String createdAt = '2026-12-19T10:00:00.000Z',
}) => {
  'id': id,
  'orderNo': 'AM-7K3F9Q',
  'status': status,
  'items':
      items ??
      [
        {
          'productId': 'pa',
          'variantId': 'a',
          'name': 'Basmati Rice',
          'variantLabel': '1 kg',
          'image': null,
          'price': 9000,
          'mrp': 12000,
          'qty': 2,
        },
      ],
  'address': {
    'name': 'Asha Rao',
    'phone': '+919876543210',
    'line1': '12 Church Street',
    'pincode': '400001',
    'location': {'lat': 18.94, 'lng': 72.83},
  },
  'delivery': delivery,
  'amounts': {'subtotal': 18000, 'deliveryFee': 2000, 'expressFee': 0, 'total': 20000},
  'payment': payment,
  'statusHistory': [
    {'status': 'placed', 'at': '2026-12-19T10:00:00.000Z', 'by': 'customer'},
    if (status == 'cancelled')
      {'status': 'cancelled', 'at': '2026-12-19T11:00:00.000Z', 'by': 'customer'},
    if (status == 'delivered')
      {'status': 'delivered', 'at': '2026-12-20T04:00:00.000Z', 'by': 'admin'},
  ],
  'canCancel': canCancel ?? const ['placed', 'confirmed'].contains(status),
  'upiLink': ?upiLink,
  'createdAt': createdAt,
};

/// Lets answers and short animations through. pumpAndSettle would wait for endless ones.
Future<void> settle(WidgetTester tester, [int times = 8]) async {
  for (var i = 0; i < times; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

/// Takes the page away, so timers left running fail the test.
Future<void> closePage(WidgetTester tester) => tester.pumpWidget(const SizedBox());
