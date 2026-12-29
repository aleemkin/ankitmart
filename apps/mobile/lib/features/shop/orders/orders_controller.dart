import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/device/push.dart';
import '../../../core/state/watches.dart';
import '../checkout/order_sender.dart';
import '../layout/shop_shell.dart';

/// The customer's orders, loaded when the tab opens. The tab stays alive in the background, so it
/// follows logins, logouts and push messages itself. The page's Polling does the rest.
class OrdersController extends GetxController with Watches {
  final orders = PagedResource<Order>((page) async {
    final result = await call(() => shopApi.orders.ordersGet(page: page));
    return (result.items, result.hasMore);
  });

  bool get _visible => ShopShell.tab.value == ShopTab.orders;

  @override
  void onInit() {
    super.onInit();
    follow(ShopShell.tab, (_) => refreshNow());
    follow(Push.to.received, (_) => refreshNow());
    follow(OrderSender.to.found, (_) => refreshNow());
    follow(shopApi.session.loggedIn, (loggedIn) {
      if (loggedIn) {
        refreshNow();
      } else {
        // The next customer on this phone must not see them.
        orders.first.reset();
        orders.hasMore.value = false;
      }
    });
    refreshNow();
  }

  /// Loads the list again, if the customer can see it.
  void refreshNow() {
    if (_visible && shopApi.session.loggedIn.value) orders.load();
  }
}

/// What the customer should know about the money, if anything.
String? paymentLine(Order order) {
  final payment = order.payment;
  if (payment.refund?.status == RefundStatus.done) return 'Refunded';
  if (payment.status == PaymentStatus.submitted) return 'Payment being checked';
  if (payment.refund != null) return 'Refund to come';
  if (payment.status == PaymentStatus.rejected && order.status != OrderStatus.cancelled) {
    return 'Payment not found';
  }
  return order.upiLink == null ? null : 'Waiting for your UPI payment';
}
