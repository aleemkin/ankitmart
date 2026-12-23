import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../core/api.dart';
import '../../../core/resource.dart';
import '../../../go.dart';
import '../../../core/watches.dart';
import '../layout/shop_shell.dart';

/// The customer's orders, loaded when the tab opens. The tab stays alive in the background, so it
/// follows logins, logouts and coming back to the app itself.
class OrdersController extends GetxController with Watches {
  final orders = PagedResource<Order>((page) async {
    final result = await call(() => shopApi.orders.ordersGet(page: page));
    return (result.items, result.hasMore);
  });

  bool get _visible => ShopShell.tab.value == ShopTab.orders;

  @override
  void onInit() {
    super.onInit();
    follow(ShopShell.tab, (_) => _refresh());
    follow(AppResume.to.count, (_) => _refresh());
    follow(shopApi.session.loggedIn, (loggedIn) {
      if (loggedIn) {
        _refresh();
      } else {
        // The next customer on this phone must not see them.
        orders.first.reset();
        orders.hasMore.value = false;
      }
    });
    _refresh();
  }

  void _refresh() {
    if (_visible && shopApi.session.loggedIn.value) orders.load();
  }

  /// Opens an order. It may have been cancelled or paid there, so the list is loaded again after.
  Future<void> open(Order order) async {
    await Go.order(order.id);
    if (!isClosed) _refresh();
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
