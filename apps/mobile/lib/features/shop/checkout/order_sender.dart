import 'dart:async';
import 'dart:io';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart' show DioException;
import 'package:get/get.dart';
import 'package:uuid/uuid.dart';

import '../../../core/api/api.dart';
import '../../../core/state/cart.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/state/shop.dart';
import '../../../core/state/store.dart';
import 'sent_order.dart';

/// How sending an order went.
sealed class SendResult {
  const SendResult();
}

class OrderPlaced extends SendResult {
  const OrderPlaced(this.order, {this.asSent = true});
  final Order order;

  /// False: it's an earlier order that went through after all, with other choices. The one just
  /// sent wasn't placed.
  final bool asSent;
}

/// No clear answer: the order may exist all the same.
class OrderUnconfirmed extends SendResult {
  const OrderUnconfirmed();
}

/// The phone has no connection, so nothing was sent.
class OrderNotSent extends SendResult {
  const OrderNotSent();
}

/// The API said no, so there is no order.
class OrderRefused extends SendResult {
  const OrderRefused(this.problem);
  final ApiProblem problem;
}

/// What is known about an order whose answer got lost.
enum LostOrder { checking, notPlaced, unknown }

/// Sends orders, and keeps the one without a clear answer on the phone, also after the app was
/// closed. The next order then uses the same idempotency key, so the API returns the order it
/// already has, or places this one: never both.
class OrderSender extends GetxService {
  static OrderSender get to => Get.isRegistered<OrderSender>()
      ? Get.find<OrderSender>()
      : Get.put(OrderSender(), permanent: true);

  static const _key = 'unanswered_order';

  /// After this long, an order the API doesn't have isn't coming any more.
  static const _giveUp = Duration(hours: 24);

  Picks _picks = const Picks();

  final _store = Get.find<Store>();
  final _unanswered = Rxn<UnansweredOrder>();
  final _state = LostOrder.checking.obs;
  final _sending = 0.obs;
  bool _asking = false;

  /// Goes up when an order that got no answer turns out to have been placed.
  final found = 0.obs;

  /// Set while checkout is open: it goes on with the order that was found, as after placing it.
  void Function(Order order)? goOn;

  @override
  void onInit() {
    super.onInit();
    _unanswered.value = _store.read(
      _key,
      (json) => UnansweredOrder.fromJson(json as Map<String, dynamic>),
    );
  }

  /// The customer's order without an answer, also while it's being sent. While their account hasn't
  /// loaded, any is taken for theirs: it's forgotten at every logout.
  UnansweredOrder? get _theirs {
    final saved = _unanswered.value;
    final me = Shop.to.me.data.value;
    if (saved == null || !shopApi.session.loggedIn.value) return null;
    return me == null || me.id == saved.userId ? saved : null;
  }

  UnansweredOrder? get _waiting => _sending.value > 0 ? null : _theirs;

  /// What the customer picked, kept while they leave checkout, such as to change the cart. After a
  /// restart, what the order without an answer was sent with.
  Picks get picks => _picks.or(_theirs?.picks);

  void pick(Picks picked) => _picks = picked.or(_picks);

  /// What to tell the customer about it, or null when there's nothing to tell. Read it inside Obx.
  LostOrder? get lost => switch (_state.value) {
    _ when _waiting == null => null,
    LostOrder.notPlaced when Cart.to.items.isEmpty => null, // nothing to place now
    final state => state,
  };

  void _save(UnansweredOrder? order) {
    _unanswered.value = order;
    _state.value = LostOrder.checking;
    unawaited(_store.write(_key, order?.toJson()));
  }

  /// Call it when the customer logs out or deletes the account. Not when a login ends by itself:
  /// the same customer could then order twice after logging in again.
  void forget() {
    _picks = const Picks();
    _save(null);
  }

  /// Takes an order that went through out of the cart, but not a second time. Returns false then.
  bool _settle(String key, Order order) {
    if (_unanswered.value?.key != key) return false;
    _save(null);
    if (order.status == OrderStatus.cancelled) return true; // the cart stays, to order again
    Cart.to.removeOrdered([
      for (final item in order.items)
        CartItemInput(productId: item.productId, variantId: item.variantId, qty: item.qty),
    ]);
    _picks = const Picks();
    return true;
  }

  /// Asks the API about the order without an answer. Returns it if it went through; then it's
  /// taken out of the cart.
  Future<Order?> ask() async {
    final waiting = _waiting;
    if (waiting == null || _asking) return null;
    _asking = true;
    Order? order;
    ApiProblem? problem;
    try {
      order = await call(
        () => shopApi.orders.ordersByKeyIdempotencyKeyGet(idempotencyKey: waiting.key),
      );
    } on ApiProblem catch (error) {
      problem = error;
    } finally {
      _asking = false;
    }
    // Sent again or forgotten meanwhile: this answer says nothing about that.
    if (!identical(_waiting, waiting)) return null;
    if (order != null) {
      _settle(waiting.key, order);
      found.value++;
      return order.status == OrderStatus.cancelled ? null : order;
    }
    if (problem?.code == ErrorCode.NOT_FOUND) {
      _state.value = LostOrder.notPlaced;
      if (DateTime.now().difference(waiting.sentAt) > _giveUp) _save(null);
    } else if (_state.value == LostOrder.checking) {
      _state.value = LostOrder.unknown;
    }
    return null;
  }

  /// Places [order] for the customer with this id.
  Future<SendResult> send(NewOrder order, {required String userId}) {
    // Also what was only preselected: they have seen it, and the next try must be the same order.
    pick(
      Picks(
        addressId: order.address.id,
        area: DeliveryLocation.to.pincode,
        delivery: order.delivery,
        payment: order.payment,
      ),
    );
    final saved = _unanswered.value;
    // An earlier try may have gone through, also when the customer has changed something since.
    final retry = saved != null && saved.userId == userId;
    return _post(order, userId, key: retry ? saved.key : const Uuid().v4(), retry: retry);
  }

  Future<SendResult> _post(
    NewOrder order,
    String userId, {
    required String key,
    required bool retry,
  }) async {
    // Saved before sending: the app may be closed before the answer comes.
    _save(UnansweredOrder(key: key, userId: userId, sentAt: DateTime.now(), picks: _picks));
    _sending.value++;
    final Order placed;
    try {
      final body = PlaceOrderBody(
        idempotencyKey: key,
        addressId: order.address.id,
        items: order.items,
        delivery: order.delivery,
        paymentMethod: order.payment,
        expectedTotal: order.total,
      );
      placed = (await shopApi.orders.ordersPost(placeOrderBody: body)).data!;
    } catch (error) {
      _sending.value--;
      final problem = ApiProblem.of(error);
      // Nothing left the phone. An earlier try may still have gone through.
      if (!retry && _neverSent(error)) {
        _save(null);
        return const OrderNotSent();
      }
      // No answer, or one that isn't the API's own, such as a proxy's: the order may be saved.
      if (problem.isOffline || problem.status >= 502 || problem.code == null) {
        return const OrderUnconfirmed();
      }
      // These come before the API looks for the earlier try, so they say nothing about it.
      if (retry && const [401, 429, 500].contains(problem.status)) return const OrderUnconfirmed();
      _save(null);
      return OrderRefused(problem);
    }
    _sending.value--;
    // The earlier try did go through, and that order is over by now: this is a new one. If it's
    // still open, it's the order they're waiting for, so it must not be placed twice.
    if (retry &&
        (placed.status == OrderStatus.cancelled || placed.status == OrderStatus.delivered)) {
      return _post(order, userId, key: const Uuid().v4(), retry: false);
    }
    _settle(key, placed);
    return OrderPlaced(placed, asSent: !retry || isWhatWasSent(placed, order));
  }

  /// The phone didn't even find the way to the server: no network, or no answer to its name.
  static bool _neverSent(Object error) {
    final cause = error is DioException ? error.error : null;
    if (cause is! SocketException) return false;
    const unreachable = 101; // Linux and Android: ENETUNREACH
    return cause.message.startsWith('Failed host lookup') ||
        cause.osError?.errorCode == unreachable;
  }
}
