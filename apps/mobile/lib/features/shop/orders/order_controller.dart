import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart' show Response;
import 'package:get/get.dart' hide Response;

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/device/push.dart';
import '../../../core/state/watches.dart';
import '../../../core/text/labels.dart';

/// One order, kept up to date, and what the customer can do with it.
class OrderController extends GetxController with Watches {
  OrderController(this.id);

  /// The order that was placed a moment ago, so its page can say so.
  static String? justPlaced;

  final String id;
  late final order = Resource<Order>(() => call(() => shopApi.orders.ordersIdGet(id: id)));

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
  Future<void> sendUtr(String utr) => _update(
    () => shopApi.orders.ordersIdPaymentPost(
      id: id,
      submitPaymentBody: SubmitPaymentBody(utr: utr),
    ),
  );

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
    super.onClose();
  }
}

/// Not delivered or cancelled yet.
bool isOpen(OrderStatus status) => orderSteps.contains(status) && status != OrderStatus.delivered;
