import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/state/cart.dart';
import '../../../core/text/format.dart';
import '../../../core/widgets/feedback.dart';

/// Asks the API what the cart really costs and whether it can be ordered, for the cart page and
/// for checkout. An answer counts only for the exact cart, pincode and delivery type it was asked
/// for, so an old one can never let an order through.
class CartQuoter {
  CartQuoter({required this.pincode, this.type = _slot, this.tellPrices = _always});

  static const _pause = Duration(milliseconds: 350);
  static DeliveryType _slot() => DeliveryType.slot;
  static bool _always() => true;

  /// Where to and how, as chosen right now. Both read observables.
  final String? Function() pincode;
  final DeliveryType Function() type;

  /// Whether to say that prices changed. Not when the page is saying so itself.
  final bool Function() tellPrices;

  /// The newest answer. It may be for an older cart: act only on [current].
  final latest = Rxn<CartQuote>();
  final problem = Rxn<ApiProblem>();
  final loading = false.obs;

  final _answered = Rxn<String>();
  String? _asked;
  int _request = 0;
  Timer? _timer;
  bool _closed = false;

  /// What has to be asked now, or null when there's nothing to price yet.
  String? get _wanted {
    final items = Cart.to.items;
    final place = pincode();
    if (items.isEmpty || place == null) return null;
    return [place, type().value, for (final i in items) '${i.variantId}*${i.qty}'].join('|');
  }

  /// The answer for the cart as it is now, or null while there is none.
  CartQuote? get current {
    final wanted = _wanted;
    final answered = _answered.value;
    return wanted != null && wanted == answered ? latest.value : null;
  }

  /// Nothing is on its way that could change what the page says.
  bool get settled => current != null || !loading.value;

  /// The cart, the place or the delivery type changed. Waits for the customer to stop tapping.
  void changed() {
    final wanted = _wanted;
    if (wanted == null) return _forget();
    if (wanted == _asked) return; // such as when only the saved prices were updated
    _asked = wanted;
    _request++; // an answer for the cart before this one is of no use now
    loading.value = true;
    _timer?.cancel();
    _timer = Timer(_pause, load);
  }

  /// Asks now, also when nothing changed: stock and prices may have.
  Future<void> load() async {
    _timer?.cancel();
    final wanted = _wanted;
    if (_closed) return;
    if (wanted == null) return _forget();
    _asked = wanted;
    final mine = ++_request;
    loading.value = true;
    final body = CartQuoteBody(
      pincode: pincode()!,
      deliveryType: type(),
      items: [for (final item in Cart.to.items) item.input],
    );
    try {
      final quote = await call(() => shopApi.orders.cartQuotePost(cartQuoteBody: body));
      if (mine != _request) return;
      latest.value = quote;
      _answered.value = wanted;
      problem.value = null;
      // The cart bar adds up the saved prices, so keep those the same as the bill.
      if (Cart.to.updatePrices(quote.lines) && tellPrices()) {
        showMessage('Some prices have changed since you added these items.');
      }
    } on ApiProblem catch (error) {
      if (mine == _request) problem.value = error;
    } finally {
      if (mine == _request) loading.value = false;
    }
  }

  void _forget() {
    _timer?.cancel();
    _request++;
    _asked = null;
    _answered.value = null;
    latest.value = null;
    problem.value = null;
    loading.value = false;
  }

  void close() {
    _closed = true;
    _request++;
    _timer?.cancel();
  }
}

/// What's wrong with a line, in words.
String? lineProblemText(CartLine line, String pincode) => switch (line.problem) {
  null => null,
  CartLineProblem.unavailable => 'No longer available',
  CartLineProblem.notInPincode => 'Not delivered to $pincode',
  CartLineProblem.outOfStock => 'Out of stock',
  CartLineProblem.notEnoughStock => 'Only ${line.stock} left',
  CartLineProblem.unknownDefaultOpenApi => "Can't be ordered right now",
};

/// Why the cart can't be ordered yet, in words. [elsewhere] is how to pick another place.
String blockerText(
  QuoteBlocker blocker,
  CartQuote quote,
  String pincode, {
  String elsewhere = 'Choose another location.',
}) => switch (blocker) {
  QuoteBlocker.storeClosed =>
    "The shop is closed right now, so we can't take new orders. Your cart is saved.",
  QuoteBlocker.pincodeNotServed => "We're not delivering to $pincode right now. $elsewhere",
  QuoteBlocker.itemsNeedAttention =>
    "Some items can't be ordered as they are. Please change or remove them.",
  QuoteBlocker.expressUnavailable =>
    "Express delivery isn't available right now. Please choose a slot.",
  QuoteBlocker.belowMinOrder =>
    'Add ${formatPaise(quote.minOrderValue - quote.subtotal)} more to order. '
        'The minimum order is ${formatPaise(quote.minOrderValue)}.',
  QuoteBlocker.unknownDefaultOpenApi =>
    "This can't be ordered right now. Please try again later, or call the shop.",
};
