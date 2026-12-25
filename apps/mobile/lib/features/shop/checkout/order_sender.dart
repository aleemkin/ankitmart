import 'dart:convert';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';
import 'package:uuid/uuid.dart';

import '../../../core/api/api.dart';
import '../../../core/state/cart.dart';

/// How sending an order went.
sealed class SendResult {
  const SendResult();
}

class OrderPlaced extends SendResult {
  const OrderPlaced(this.order);
  final Order order;
}

/// No clear answer: the order may exist all the same.
class OrderUnconfirmed extends SendResult {
  const OrderUnconfirmed();
}

/// The API said no, so there is no order.
class OrderRefused extends SendResult {
  const OrderRefused(this.problem);
  final ApiProblem problem;
}

/// Sends orders, and remembers the last one without a clear answer, also after checkout is closed.
/// Sending the same order again then uses the same idempotency key, and the API returns the order
/// it already has instead of placing a second one.
class OrderSender extends GetxService {
  static OrderSender get to => Get.isRegistered<OrderSender>()
      ? Get.find<OrderSender>()
      : Get.put(OrderSender(), permanent: true);

  static String newKey() => const Uuid().v4();

  /// What the customer picked, kept while they leave checkout, such as to change the cart.
  DeliveryChoice? pickedDelivery;
  PaymentMethod? pickedPayment;

  PlaceOrderBody? _unanswered;
  String? _lastPlaced;

  /// Sends [order]. Its own key is the one of this visit to checkout.
  Future<SendResult> send(PlaceOrderBody order) {
    final waiting = _unanswered;
    // The same order again after leaving checkout and coming back keeps its key too.
    return _post(
      waiting != null && _same(waiting, order) ? _withKey(order, waiting.idempotencyKey) : order,
    );
  }

  Future<SendResult> _post(PlaceOrderBody body) async {
    final retry = _unanswered?.idempotencyKey == body.idempotencyKey;
    _unanswered = body;
    final Order order;
    try {
      order = await call(() => shopApi.orders.ordersPost(placeOrderBody: body));
    } on ApiProblem catch (problem) {
      // No answer, or one that isn't the API's own, such as a proxy's: the order may be saved.
      if (problem.isOffline || problem.status >= 502 || problem.code == null) {
        return const OrderUnconfirmed();
      }
      // These come before the API looks for the earlier try, so they say nothing about it.
      if (retry && const [401, 429, 500].contains(problem.status)) return const OrderUnconfirmed();
      _unanswered = null;
      return OrderRefused(problem);
    }
    _unanswered = null;
    // An earlier try did go through, and that order is over by now: this is a new one. If it's
    // still open, it's the order they're waiting for, so it must not be placed twice.
    if (order.status == OrderStatus.cancelled || order.status == OrderStatus.delivered) {
      return _post(_withKey(body, newKey()));
    }
    if (order.id != _lastPlaced) {
      // Two answers for one order must not empty the cart twice.
      _lastPlaced = order.id;
      Cart.to.removeOrdered([
        for (final item in order.items)
          CartItemInput(productId: item.productId, variantId: item.variantId, qty: item.qty),
      ]);
    }
    pickedDelivery = null;
    pickedPayment = null;
    return OrderPlaced(order);
  }

  /// Whether both ask for the same thing. The total is only what the customer saw.
  static bool _same(PlaceOrderBody a, PlaceOrderBody b) => _contents(a) == _contents(b);

  static String _contents(PlaceOrderBody order) =>
      jsonEncode({...order.toJson(), 'idempotencyKey': '', 'expectedTotal': 0});

  static PlaceOrderBody _withKey(PlaceOrderBody order, String key) => PlaceOrderBody(
    idempotencyKey: key,
    addressId: order.addressId,
    items: order.items,
    delivery: order.delivery,
    paymentMethod: order.paymentMethod,
    expectedTotal: order.expectedTotal,
  );
}
