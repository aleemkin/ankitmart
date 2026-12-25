import 'package:get/get.dart';

import '../../../core/api/resource.dart';
import '../../../core/state/cart.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/state/watches.dart';
import '../../../go.dart';
import 'cart_quoter.dart';

/// Keeps the cart page's prices and problems up to date while it's open.
class CartController extends GetxController with Watches {
  final quoter = CartQuoter(pincode: () => DeliveryLocation.to.pincode);

  @override
  void onInit() {
    super.onInit();
    quoter.load();
    follow(Cart.to.items, (_) => quoter.changed());
    follow(DeliveryLocation.to.area, (_) => quoter.changed());
    follow(AppResume.to.count, (_) => quoter.load());
  }

  /// Checkout can only be opened with an answer for exactly this cart.
  bool get canCheckout => quoter.current?.canOrder ?? false;

  Future<void> checkout() async {
    if (!canCheckout) return;
    await Go.checkout();
    if (!isClosed) await quoter.load(); // came back: things may have changed meanwhile
  }

  @override
  void onClose() {
    quoter.close();
    super.onClose();
  }
}
