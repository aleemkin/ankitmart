import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/features/shop/checkout/offers.dart';
import 'package:ankitmart/features/shop/checkout/order_sender.dart';
import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/orders.dart';

PlaceOrderBody order(String key, {int qty = 2, int total = 20000}) => PlaceOrderBody(
  idempotencyKey: key,
  addressId: 'home',
  items: [CartItemInput(productId: 'pa', variantId: 'a', qty: qty)],
  delivery: DeliveryChoice(type: DeliveryType.express),
  paymentMethod: PaymentMethod.cod,
  expectedTotal: total,
);

void main() {
  late FakeApi api;
  List<Object?> keys() => [for (final body in api.sent('POST /orders')) body['idempotencyKey']];

  setUp(() async => api = await start(items: [cartItem('a', qty: 3)]));

  test('the same order after no answer keeps its key, also from a new visit', () async {
    api.on('POST /orders', (_) => noAnswer);
    expect(await OrderSender.to.send(order('visit-1')), isA<OrderUnconfirmed>());
    expect(Cart.to.qtyOf('a'), 3);

    api.on('POST /orders', (_) => (201, orderJson()));
    // The total may have changed since: it's still the same order.
    expect(await OrderSender.to.send(order('visit-2', total: 21000)), isA<OrderPlaced>());
    expect(keys(), ['visit-1', 'visit-1']);
    expect(Cart.to.qtyOf('a'), 1, reason: 'only what was ordered leaves the cart');

    await OrderSender.to.send(order('visit-3'));
    expect(keys().last, 'visit-3', reason: 'an answered order is not remembered');
  });

  test('a different order after no answer uses the key of its own visit', () async {
    api.on('POST /orders', (_) => noAnswer);
    await OrderSender.to.send(order('visit-1'));
    await OrderSender.to.send(order('visit-2', qty: 1));
    expect(keys(), ['visit-1', 'visit-2']);
  });

  test('a page from a proxy is no answer, a refusal of the API is', () async {
    api.on('POST /orders', (_) => (502, '<html>bad gateway</html>'));
    expect(await OrderSender.to.send(order('visit-1')), isA<OrderUnconfirmed>());
    api.on('POST /orders', (_) => (200, '<html>log in to the wifi</html>'));
    expect(await OrderSender.to.send(order('visit-2')), isA<OrderUnconfirmed>());
    api.on('POST /orders', (_) => refused('OUT_OF_STOCK', 'Only 1 left.'));
    final result = await OrderSender.to.send(order('visit-3'));
    expect((result as OrderRefused).problem.message, 'Only 1 left.');
    await OrderSender.to.send(order('visit-4'));
    expect(keys(), ['visit-1', 'visit-1', 'visit-1', 'visit-4']);
  });

  test('a retry the API turned away unread stays unconfirmed, a first try does not', () async {
    for (final (code, status) in [('RATE_LIMITED', 429), ('INTERNAL', 500)]) {
      final visit = 'visit-$status';
      api.on('POST /orders', (_) => refused(code, 'No.', status));
      expect(await OrderSender.to.send(order('first-$status')), isA<OrderRefused>());
      api.on('POST /orders', (_) => noAnswer);
      expect(await OrderSender.to.send(order(visit)), isA<OrderUnconfirmed>());
      api.on('POST /orders', (_) => refused(code, 'No.', status));
      expect(await OrderSender.to.send(order('later')), isA<OrderUnconfirmed>());
      api.on('POST /orders', (_) => refused('OUT_OF_STOCK', 'Only 1 left.'));
      expect(await OrderSender.to.send(order('last')), isA<OrderRefused>());
      expect(keys().reversed.take(3), everyElement(visit), reason: 'the key is kept');
    }
  });

  test('when the earlier try was placed and is over by now, a new order is placed', () async {
    api.on(
      'POST /orders',
      (body) => body['idempotencyKey'] == 'visit-1'
          ? (200, orderJson(id: 'old', status: 'cancelled'))
          : (201, orderJson(id: 'new')),
    );
    final result = await OrderSender.to.send(order('visit-1'));
    expect((result as OrderPlaced).order.id, 'new');
    expect(keys(), hasLength(2));
    expect(keys().last, isNot('visit-1'));
    expect(Cart.to.qtyOf('a'), 1);
  });

  test('two answers for one order take it out of the cart once', () async {
    api.on('POST /orders', (_) => (200, orderJson(items: [_line(1)])));
    await Future.wait([
      OrderSender.to.send(order('visit-1', qty: 1)),
      OrderSender.to.send(order('visit-1', qty: 1)),
    ]);
    expect(Cart.to.qtyOf('a'), 2);
  });

  test('what is offered', () {
    final options = DeliveryOptions.fromJson(slotsJson);
    final first = firstChoice(options)!;
    expect(first.slotId, 's1');
    expect(isStillOffered(first, options), isTrue);
    expect(
      isStillOffered(
        DeliveryChoice(type: DeliveryType.slot, slotId: 's1', date: '2026-12-23'),
        options,
      ),
      isFalse,
    );
    expect(placeLabel(PaymentMethod.upi, 20000), 'Place order · pay ₹200 by UPI');
    expect(placeLabel(PaymentMethod.cod, 20000), 'Place order · ₹200');
    expect(placeLabel(PaymentMethod.cod, null), 'Place order');
  });
}

Map<String, Object?> _line(int qty) => {
  'productId': 'pa',
  'variantId': 'a',
  'name': 'Basmati Rice',
  'variantLabel': '1 kg',
  'image': null,
  'price': 9000,
  'mrp': 12000,
  'qty': qty,
};
