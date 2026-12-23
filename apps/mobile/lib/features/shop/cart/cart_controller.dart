import 'package:get/get.dart';

import '../../../core/cart.dart';
import '../../../core/delivery_location.dart';
import '../../../core/resource.dart';
import '../../../go.dart';
import 'cart_quoter.dart';
import '../../../core/watches.dart';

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
