import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import '../../../core/api/resource.dart';
import '../../../core/state/cart.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/state/watches.dart';
import '../../../core/text/format.dart';
import '../../../go.dart';
import 'cart_quoter.dart';

/// Keeps the cart page's prices and problems up to date while it's open.
class CartController extends GetxController with Watches {
  final quoter = CartQuoter(pincode: () => DeliveryLocation.to.pincode);
  final _rows = <String, GlobalKey>{};

  /// Finds a line on the page, to scroll to it.
  GlobalKey rowKey(String variantId) => _rows.putIfAbsent(variantId, GlobalKey.new);

  @override
  void onInit() {
    super.onInit();
    quoter.load();
    follow(Cart.to.items, (_) => quoter.changed());
    follow(DeliveryLocation.to.code, (_) => quoter.changed());
    follow(AppResume.to.count, (_) => quoter.load());
  }

  /// Checkout can only be opened with an answer for exactly this cart.
  bool get canCheckout => quoter.current?.canOrder ?? false;

  /// The lines that can't be ordered as they are.
  List<CartLine> get problems => [
    for (final line in quoter.current?.lines ?? const <CartLine>[])
      if (line.problem != null) line,
  ];

  /// Why it can't, for the button. The notices are at the top of what may be a long cart.
  String? get reason {
    if (canCheckout) return null;
    final pincode = DeliveryLocation.to.pincode;
    if (pincode == null) return 'Set your pincode to check out.';
    final quote = quoter.current;
    final blocker = quote?.blockers.firstOrNull;
    if (blocker == QuoteBlocker.itemsNeedAttention) {
      return "${plural(problems.length, 'item')} can't be ordered.";
    }
    if (blocker != null) return blockerText(blocker, quote!, pincode);
    return quoter.loading.value ? null : quoter.problem.value?.message;
  }

  void showProblem() {
    final row = _rows[problems.firstOrNull?.variantId]?.currentContext;
    if (row == null) return;
    Scrollable.ensureVisible(
      row,
      alignment: 0.1,
      duration: MediaQuery.disableAnimationsOf(row)
          ? Duration.zero
          : const Duration(milliseconds: 250),
    );
  }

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
