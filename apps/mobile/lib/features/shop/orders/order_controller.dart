import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart' show Response;
import 'package:flutter/widgets.dart' show TextEditingController;
import 'package:get/get.dart' hide Response;

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/device/push.dart';
import '../../../core/state/shop.dart';
import '../../../core/state/watches.dart';
import '../../../core/text/labels.dart';

/// One order, kept up to date, and what the customer can do with it.
class OrderController extends GetxController with Watches {
  OrderController(this.id);

  /// The order that was placed a moment ago, so its page can say so.
  static String? justPlaced;

  final String id;
  late final order = Resource<Order>(() => call(() => shopApi.orders.ordersIdGet(id: id)));

  /// The typed UTR number and why it was refused. Kept here, so they stay when the shop cancels the
  /// order meanwhile and the form moves to another place.
  final utr = TextEditingController();
  final utrError = RxnString();

  /// Why a UTR number wasn't taken, when the order was paid at the door meanwhile.
  String? get utrRefused => Shop.to.refusedUtrs[id];

  @override
  void onInit() {
    super.onInit();
    follow(shopApi.session.loggedIn, (loggedIn) => loggedIn ? load() : order.reset());
    follow(Push.to.received, (_) => load());
    load();
  }

  Future<void> load() async {
    if (shopApi.session.loggedIn.value) await order.load();
  }

  /// The shop still has something to do: deliver it, check the payment, or send the refund.
  bool get waiting {
    final now = order.data.value;
    return now != null &&
        (isOpen(now.status) ||
            now.payment.status == PaymentStatus.submitted ||
            now.payment.refund?.status == RefundStatus.pending);
  }

  /// Throws an [ApiProblem] when it's refused, often because the order changed meanwhile: then the
  /// page shows it as it is now.
  Future<void> cancel(String reason) => _update(
    () => shopApi.orders.ordersIdCancelPost(
      id: id,
      cancelOrderBody: CancelOrderBody(reason: reason.isEmpty ? null : reason),
    ),
  );

  /// Sends the UTR number of the UPI payment. The API takes it only once.
  Future<void> sendUtr(String utr) async {
    try {
      await _update(
        () => shopApi.orders.ordersIdPaymentPost(
          id: id,
          submitPaymentBody: SubmitPaymentBody(utr: utr),
        ),
      );
    } on ApiProblem {
      // Only the answer got lost: the order has the number.
      if (order.data.value?.payment.utr != utr) rethrow;
    }
  }

  Future<void> _update(Future<Response<Order>> Function() request) async {
    try {
      order.set(await call(request));
    } on ApiProblem {
      await load();
      rethrow;
    }
  }

  @override
  void onClose() {
    if (justPlaced == id) justPlaced = null;
    utr.dispose();
    super.onClose();
  }
}

/// Not delivered or cancelled yet.
bool isOpen(OrderStatus status) => orderSteps.contains(status) && status != OrderStatus.delivered;

/// The UTR is sent once, also after the order was cancelled: the payment is then sent back.
bool canSendUtr(Order order) =>
    order.payment.method == PaymentMethod.upi && order.payment.status == PaymentStatus.pending;

/// When and by whom the order got this status. Null if it hasn't had it.
StatusChange? changeTo(Order order, OrderStatus status) =>
    order.statusHistory.firstWhereOrNull((change) => change.status == status);
