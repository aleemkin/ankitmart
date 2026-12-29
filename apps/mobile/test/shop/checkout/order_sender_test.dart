import 'dart:async';
import 'dart:io';

import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/features/shop/checkout/offers.dart';
import 'package:ankitmart/features/shop/checkout/order_sender.dart';
import 'package:ankitmart/features/shop/checkout/sent_order.dart';
import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

import '../../fakes/orders.dart';

Address address({String line1 = '12 Church Street'}) =>
    Address.fromJson({...addressJson('home'), 'line1': line1});

/// What the default orderJson() holds.
NewOrder order({
  int qty = 2,
  int total = 20000,
  PaymentMethod payment = PaymentMethod.cod,
  String line1 = '12 Church Street',
}) => (
  address: address(line1: line1),
  items: [CartItemInput(productId: 'pa', variantId: 'a', qty: qty)],
  delivery: DeliveryChoice(
    type: DeliveryType.slot,
    slotId: 's1',
    date: '2999-12-24',
    slotLabel: '7–9 AM',
  ),
  payment: payment,
  total: total,
);

const me = 'aaaaaaaaaaaaaaaaaaaaaaaa';

Future<SendResult> send(NewOrder order, {String userId = me}) =>
    OrderSender.to.send(order, userId: userId);

/// The app was closed and opened again: only what's stored on the phone is left.
void restart() => Get.delete<OrderSender>(force: true);

void main() {
  late FakeApi api;
  List<Object?> keys() => [for (final body in api.sent('POST /orders')) body['idempotencyKey']];

  setUp(() async => api = await start(items: [cartItem('a', qty: 3)]));

  test('the same order after no answer keeps its key, also after a restart', () async {
    api.on('POST /orders', (_) => noAnswer);
    expect(await send(order()), isA<OrderUnconfirmed>());
    expect(Cart.to.qtyOf('a'), 3);
    restart();

    api.on('POST /orders', (_) => (201, orderJson()));
    // The total may have changed since: it's still the same order.
    final result = await send(order(total: 21000)) as OrderPlaced;
    expect(result.asSent, isTrue);
    expect(keys(), hasLength(2));
    expect(keys().toSet(), hasLength(1));
    expect(Cart.to.qtyOf('a'), 1, reason: 'only what was ordered leaves the cart');

    restart();
    await send(order());
    expect(keys().toSet(), hasLength(2), reason: 'an answered order is not remembered');
  });

  test('a changed order keeps the key, and says when the earlier one had gone through', () async {
    api.on('POST /orders', (_) => noAnswer);
    await send(order());
    // The API has the first order, so it returns that one.
    api.on('POST /orders', (_) => (201, orderJson()));
    for (final changed in [order(payment: PaymentMethod.upi), order(line1: 'Office')]) {
      final result = await send(changed) as OrderPlaced;
      expect(result.asSent, isFalse);
      expect(
        earlierOrderText(result.order),
        "Your earlier order went through, so we didn't place another one. It goes to 12 Church "
        'Street, to be paid on delivery. To change it, cancel it and order again.',
      );
      api.on('POST /orders', (_) => noAnswer);
      await send(order());
      api.on('POST /orders', (_) => (201, orderJson()));
    }
    expect(keys()[0], keys()[1]);
    expect(keys()[2], keys()[3]);
    expect(keys()[2], isNot(keys()[0]));
  });

  test('somebody else never gets the key of an order that is not theirs', () async {
    api.on('POST /orders', (_) => noAnswer);
    await send(order());
    await send(order(), userId: 'somebody else');
    expect(keys().toSet(), hasLength(2));
  });

  test('a page from a proxy is no answer, a refusal of the API is', () async {
    api.on('POST /orders', (_) => (502, '<html>bad gateway</html>'));
    expect(await send(order()), isA<OrderUnconfirmed>());
    api.on('POST /orders', (_) => (200, '<html>log in to the wifi</html>'));
    expect(await send(order()), isA<OrderUnconfirmed>());
    api.on('POST /orders', (_) => refused('OUT_OF_STOCK', 'Only 1 left.'));
    expect((await send(order()) as OrderRefused).problem.message, 'Only 1 left.');
    expect(keys().toSet(), hasLength(1));
    await send(order());
    expect(keys().toSet(), hasLength(2));
  });

  test('a retry the API turned away unread stays unconfirmed, a first try does not', () async {
    for (final (code, status) in [('RATE_LIMITED', 429), ('INTERNAL', 500)]) {
      api.on('POST /orders', (_) => refused(code, 'No.', status));
      expect(await send(order()), isA<OrderRefused>());
      api.on('POST /orders', (_) => noAnswer);
      expect(await send(order()), isA<OrderUnconfirmed>());
      final kept = keys().last;
      api.on('POST /orders', (_) => refused(code, 'No.', status));
      expect(await send(order()), isA<OrderUnconfirmed>());
      api.on('POST /orders', (_) => refused('OUT_OF_STOCK', 'Only 1 left.'));
      expect(await send(order()), isA<OrderRefused>());
      expect(keys().reversed.take(3), everyElement(kept), reason: 'the key is kept');
    }
  });

  test('without a connection nothing was sent, unless an earlier try may have been', () async {
    for (final error in const [
      SocketException("Failed host lookup: 'api.ankitmart.in'", osError: OSError('No address', 7)),
      SocketException('Connection failed', osError: OSError('Network is unreachable', 101)),
    ]) {
      api.on('POST /orders', (_) => throw error);
      expect(await send(order()), isA<OrderNotSent>());
      expect(OrderSender.to.lost, isNull);
      api.on('POST /orders', (_) => noAnswer);
      await send(order());
      api.on('POST /orders', (_) => throw error);
      expect(await send(order()), isA<OrderUnconfirmed>());
      OrderSender.to.forget();
    }
    api.on('POST /orders', (_) => throw const SocketException('Connection reset by peer'));
    expect(await send(order()), isA<OrderUnconfirmed>());
  });

  test('when the earlier try was placed and is over by now, a new order is placed', () async {
    api.on('POST /orders', (_) => noAnswer);
    await send(order());
    final first = keys().single;
    api.on(
      'POST /orders',
      (body) => body['idempotencyKey'] == first
          ? (200, orderJson(id: 'old', status: 'cancelled'))
          : (201, orderJson(id: 'new')),
    );
    expect((await send(order()) as OrderPlaced).order.id, 'new');
    expect(keys(), hasLength(3));
    expect(keys().last, isNot(first));
    expect(Cart.to.qtyOf('a'), 1);
  });

  test('two answers for one order take it out of the cart once', () async {
    api.on('POST /orders', (_) => (200, orderJson(items: [_line(1)])));
    await Future.wait([send(order(qty: 1)), send(order(qty: 1))]);
    expect(keys().toSet(), hasLength(1));
    expect(Cart.to.qtyOf('a'), 2);
  });

  group('asking about an order without an answer', () {
    late String key;
    Future<void> lose() async {
      api.on('POST /orders', (_) => noAnswer);
      await send(order());
      key = keys().last! as String;
      restart();
    }

    test('found: it leaves the cart', () async {
      await lose();
      expect(OrderSender.to.lost, LostOrder.checking);
      api.on('GET /orders/by-key/$key', (_) => (200, orderJson()));
      expect((await OrderSender.to.ask())?.id, 'o1');
      expect(Cart.to.qtyOf('a'), 1);
      expect(OrderSender.to.lost, isNull);
      expect(OrderSender.to.found.value, 1);
      restart();
      expect(OrderSender.to.lost, isNull);
    });

    test('found but cancelled: the cart stays, and nothing is said', () async {
      await lose();
      api.on('GET /orders/by-key/$key', (_) => (200, orderJson(status: 'cancelled')));
      expect(await OrderSender.to.ask(), isNull);
      expect(Cart.to.qtyOf('a'), 3);
      expect(OrderSender.to.lost, isNull);
    });

    test('not there: the next try still uses the key, as it may only be late', () async {
      await lose();
      api.on('GET /orders/by-key/$key', (_) => refused('NOT_FOUND', 'Order not found', 404));
      expect(await OrderSender.to.ask(), isNull);
      expect(OrderSender.to.lost, LostOrder.notPlaced);
      await send(order());
      expect(keys().last, key);
      Cart.to.items.clear();
      await OrderSender.to.ask();
      expect(OrderSender.to.lost, isNull, reason: 'nothing to place now');
    });

    test('no answer: nobody knows, until there is one', () async {
      await lose();
      api.on('GET /orders/by-key/$key', (_) => noAnswer);
      expect(await OrderSender.to.ask(), isNull);
      expect(OrderSender.to.lost, LostOrder.unknown);
      // A page that isn't the API's own says nothing either.
      api.on('GET /orders/by-key/$key', (_) => (404, '<html>not found</html>'));
      await OrderSender.to.ask();
      expect(OrderSender.to.lost, LostOrder.unknown);
    });

    test('forgotten at logout, and after a day', () async {
      await lose();
      OrderSender.to.forget();
      restart();
      expect(OrderSender.to.lost, isNull);

      await Get.find<Store>().write('unanswered_order', {
        'key': 'old',
        'userId': me,
        'sentAt': DateTime.now().subtract(const Duration(hours: 25)).millisecondsSinceEpoch,
      });
      restart();
      api.on('GET /orders/by-key/old', (_) => refused('NOT_FOUND', 'Order not found', 404));
      await OrderSender.to.ask();
      expect(OrderSender.to.lost, isNull);
    });

    test('an order sent again meanwhile is not touched by the answer', () async {
      await lose();
      final answer = Completer<(int, Object)>();
      api.on('GET /orders/by-key/$key', (_) => answer.future);
      final asking = OrderSender.to.ask();
      await send(order());
      answer.complete((200, orderJson()));
      expect(await asking, isNull);
      expect(Cart.to.qtyOf('a'), 3);
      expect(OrderSender.to.lost, LostOrder.checking);
    });
  });

  test('what is offered', () {
    final options = DeliveryOptions.fromJson(slotsJson);
    final first = firstChoice(options)!;
    expect(first.slotId, 's1');
    expect(first.slotLabel, '7–9 AM');
    expect(isStillOffered(first, options), isTrue);
    expect(
      isStillOffered(
        DeliveryChoice(
          type: DeliveryType.slot,
          slotId: 's1',
          date: first.date,
          slotLabel: '5–7 AM',
        ),
        options,
      ),
      isFalse,
      reason: 'the shop changed its time',
    );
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
