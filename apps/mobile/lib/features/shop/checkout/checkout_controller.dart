import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/cart.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/state/shop.dart';
import '../../../core/state/watches.dart';
import '../../../core/widgets/feedback.dart';
import '../../../go.dart';
import '../cart/cart_quoter.dart';
import '../layout/shop_shell.dart';
import '../orders/order_controller.dart';
import 'checkout_choices.dart';
import 'offers.dart';
import 'order_sender.dart';
import 'sent_order.dart';
import 'unconfirmed.dart';

/// One visit to checkout: what's chosen, what it costs, and placing the order.
class CheckoutController extends GetxController with Watches, CheckoutChoices {
  CheckoutController({required this.onScreen});

  /// Whether no other page, such as the login, is open over checkout.
  final bool Function() onScreen;

  /// Where the shop delivers. Without the list, any address can be chosen: the API decides.
  final served = Resource<ServedAreaList>(() => call(shopApi.catalog.pincodesGet));
  final sending = false.obs;

  /// An order whose answer got lost, found while another page was open over checkout.
  Order? _found;

  /// The last try was refused because of new prices, and the page says so.
  bool _pricesRefused = false;

  late final quoter = CartQuoter(
    pincode: () => _pincode,
    type: () => delivery.value?.type ?? DeliveryType.slot,
    tellPrices: () => !_pricesRefused || refused.value == null,
  );

  /// Without any address yet, the bill is for the area the customer shops in.
  String? get _pincode =>
      address?.pincode ??
      (addresses.data.value?.items.isEmpty ?? false ? DeliveryLocation.to.pincode : null);

  String get place => _pincode ?? '';

  /// Everything is chosen, and the total is the one for exactly these choices.
  bool get ready =>
      address != null &&
      delivery.value != null &&
      payment.value != null &&
      !sending.value &&
      !addresses.loading.value &&
      (quoter.current?.canOrder ?? false);

  @override
  void onInit() {
    super.onInit();
    startChoices();
    OrderSender.to.goOn = _goOn;
    follow(addresses.data, (_) {
      quoter.changed();
      checkAddress();
    });
    follow(options.data, (_) => checkDelivery());
    follow(Shop.to.settings.data, (_) => checkPayment());
    follow(Cart.to.items, (_) => quoter.changed());
    follow(addressId, (_) {
      quoter.changed();
      addressChanged();
    });
    follow(delivery, (_) => quoter.changed());
    follow(DeliveryLocation.to.code, (_) => quoter.changed());
    follow(quoter.latest, (quote) {
      // Express was switched off meanwhile: load what can be chosen now.
      if (quote?.blockers.contains(QuoteBlocker.expressUnavailable) ?? false) options.load();
    });
    follow(shopApi.session.loggedIn, (loggedIn) {
      if (loggedIn) return refreshAll();
      _found = null; // the next login may be somebody else's
      addresses.reset();
      addressId.value = null;
      addressGone.value = false;
    });
    refreshAll();
  }

  /// Every few minutes, and when the customer comes back to checkout.
  void tick() {
    if (_found case final order?) return _goOn(order);
    refreshAll();
  }

  /// The last order did go through, and may have to be paid: go on as after placing it.
  void _goOn(Order order) {
    if (!onScreen()) {
      _found = order; // not while they are typing on the page above
      return;
    }
    _found = null;
    sending.value = true; // so the page doesn't show an empty cart while it closes
    unawaited(_placed(order, asSent: true));
  }

  void refreshAll() {
    if (!shopApi.session.loggedIn.value || sending.value) return;
    addresses.load();
    options.load();
    served.load();
    Shop.to.load();
    quoter.load();
  }

  /// The first reason why the order can't be placed yet, for the button: the notices are far below
  /// the first step.
  String? get reason {
    if (ready || sending.value || addresses.loading.value || !quoter.settled) return null;
    if (addresses.data.value?.items.isEmpty ?? true) {
      return 'Add a delivery address to place your order.';
    }
    if (address == null) return 'Choose a delivery address.';
    if (delivery.value == null) {
      return firstChoice(options.data.value!) == null
          ? 'There are no delivery times left right now.'
          : 'Choose a delivery time.';
    }
    if (paymentGone.value != null) return 'Choose how to pay.';
    final quote = quoter.current;
    final blocker = quote?.blockers.firstOrNull;
    if (blocker != null) return blockerOf(blocker, quote!);
    return quoter.problem.value?.message;
  }

  String blockerOf(QuoteBlocker blocker, CartQuote quote) =>
      blockerText(blocker, quote, place, elsewhere: 'Choose or add another address.');

  /// Places the order and says how it went, also when the customer has left checkout meanwhile:
  /// the request carries on, and they must know whether there is an order.
  Future<void> placeOrder() async {
    final customer = Shop.to.me.data.value;
    if (!ready || customer == null) return;
    refused.value = null;
    sending.value = true;
    final result = await OrderSender.to.send((
      address: address!,
      items: [for (final item in Cart.to.items) item.input],
      delivery: delivery.value!,
      payment: payment.value!,
      total: quoter.current!.total,
    ), userId: customer.id);
    switch (result) {
      case OrderPlaced(:final order, :final asSent):
        await _placed(order, asSent: asSent);
      case OrderUnconfirmed():
        if (isClosed) return showUnconfirmed();
        _afterFailure();
        await askAboutLostOrder();
      case OrderNotSent():
        const text =
            "You're offline, so your order wasn't sent. Connect to the internet, then tap Place "
            'order again.';
        if (isClosed) return showMessage(text);
        refused.value = text;
        _afterFailure();
      case OrderRefused(:final problem):
        _refused(problem);
    }
  }

  Future<void> _placed(Order order, {required bool asSent}) async {
    messengerKey.currentState?.hideCurrentSnackBar();
    if (!asSent) {
      final away = isClosed;
      showOrderMessage(
        earlierOrderText(order),
        action: away ? 'See order' : null,
        onAction: () => Go.order(order.id),
      );
      if (away) return;
    } else if (isClosed) {
      return showMessage(
        'Your order is placed. You can see it in Your orders.',
        action: 'Your orders',
        onAction: () => Go.shop(tab: ShopTab.orders),
      );
    } else {
      OrderController.justPlaced = order.id;
    }
    Go.shop(tab: ShopTab.orders);
    await Go.order(order.id);
  }

  void _refused(ApiProblem problem) {
    _pricesRefused = problem.code == ErrorCode.CONFLICT;
    final text = _pricesRefused
        ? "Your order wasn't placed: prices have changed. Please check the new total, then place "
              'your order.'
        : "Your order wasn't placed. ${problem.message}";
    if (isClosed) return showMessage(text);
    refused.value = text;
    _afterFailure();
    if (problem.code == ErrorCode.SLOT_UNAVAILABLE ||
        problem.code == ErrorCode.EXPRESS_UNAVAILABLE) {
      dropDelivery();
    }
  }

  /// Shows what changed: addresses, stock and prices, delivery times, or the shop's switches.
  void _afterFailure() {
    sending.value = false;
    refreshAll();
  }

  @override
  void onClose() {
    if (OrderSender.to.goOn == _goOn) OrderSender.to.goOn = null;
    quoter.close();
    super.onClose();
  }
}
