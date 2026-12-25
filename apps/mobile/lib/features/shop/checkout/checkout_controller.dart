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
import 'offers.dart';
import 'order_sender.dart';
import 'unconfirmed.dart';

/// One visit to checkout: what's chosen, what it costs, and placing the order.
class CheckoutController extends GetxController with Watches {
  final addresses = Resource<AddressList>(() => call(shopApi.account.addressesGet));
  final options = Resource<DeliveryOptions>(() => call(shopApi.catalog.slotsGet));

  /// Where the shop delivers. Without the list, any address can be chosen: the API decides.
  final served = Resource<ServedAreaList>(() => call(shopApi.catalog.pincodesGet));

  final addressId = RxnString();
  final delivery = Rxn<DeliveryChoice>();

  /// What the customer had chosen isn't offered any more, so they have to choose again.
  final choiceGone = false.obs;
  final payment = Rxn<PaymentMethod>();
  final sending = false.obs;

  /// The last try got no clear answer, so there may be an order already.
  final unconfirmed = false.obs;

  late final quoter = CartQuoter(
    pincode: () => _pincode,
    type: () => delivery.value?.type ?? DeliveryType.slot,
  );

  // One key for this visit to checkout: sending the order again (after a dropped connection, or a
  // double tap) returns the same order instead of placing a second one.
  final _visitKey = OrderSender.newKey();
  bool _preselected = false;
  String? _shownFor;

  Address? get address =>
      addresses.data.value?.items.firstWhereOrNull((a) => a.id == addressId.value);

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
    delivery.value = OrderSender.to.pickedDelivery;
    payment.value = OrderSender.to.pickedPayment;
    _preselected = delivery.value != null;
    follow(addresses.data, (_) => _chooseAddress());
    follow(options.data, (_) => _checkDelivery());
    follow(Shop.to.settings.data, (_) => _checkPayment());
    follow(Cart.to.items, (_) => quoter.changed());
    follow(addressId, (_) => _addressChanged());
    follow(delivery, (_) => quoter.changed());
    follow(DeliveryLocation.to.area, (_) => quoter.changed());
    follow(quoter.latest, (quote) {
      // Express was switched off meanwhile: load what can be chosen now.
      if (quote?.blockers.contains(QuoteBlocker.expressUnavailable) ?? false) options.load();
    });
    follow(shopApi.session.loggedIn, (loggedIn) => loggedIn ? refreshAll() : addresses.reset());
    _checkPayment();
    refreshAll();
  }

  void refreshAll() {
    if (!shopApi.session.loggedIn.value || sending.value) return;
    addresses.load();
    options.load();
    served.load();
    Shop.to.settings.load();
    quoter.load();
  }

  // ── Address ──────────────────────────────────────────────────────────────────────────────────
  /// Starts with an address in the area the customer shops in: the default one if it's there.
  void _chooseAddress() {
    final all = addresses.data.value?.items;
    if (all == null) return;
    if (address == null) {
      final here = [
        for (final a in all)
          if (a.pincode == DeliveryLocation.to.pincode) a,
      ];
      final first =
          here.firstWhereOrNull((a) => a.isDefault) ??
          here.firstOrNull ??
          all.firstWhereOrNull((a) => a.isDefault) ??
          all.firstOrNull;
      addressId.value = first?.id;
    }
    _addressChanged();
  }

  void _addressChanged() {
    quoter.changed();
    final pincode = address?.pincode;
    if (pincode == null || pincode == _shownFor) return;
    _shownFor = pincode;
    if (DeliveryLocation.to.pincode != pincode) unawaited(_shopAt(pincode));
  }

  /// The shop then shows products for the address the customer is ordering to.
  Future<void> _shopAt(String pincode) async {
    try {
      final result = await call(() => shopApi.catalog.pincodesCheckCodeGet(code: pincode));
      if (isClosed || !result.serviceable || address?.pincode != pincode) return;
      final area = result.area ?? '';
      DeliveryLocation.to.choose(pincode, area);
      final place = [area, pincode].where((part) => part.isNotEmpty).join(', ');
      showMessage('Now showing what we deliver to $place');
    } on ApiProblem {
      // Only a convenience: checkout itself uses the address.
    }
  }

  /// Adds an address, or changes [id], and chooses it.
  Future<void> editAddress([String? id]) async {
    final saved = await Go.addressForm(id: id);
    if (isClosed || saved == null) return;
    await addresses.load();
    if (isClosed) return;
    if (addresses.problem.value case final problem?) return showProblem(problem);
    addressId.value = saved;
  }

  // ── Delivery and payment ─────────────────────────────────────────────────────────────────────
  /// The first slot until the customer picks one. When the chosen one closes, they choose again:
  /// it's never swapped for another time, or for Express, which can cost extra.
  void _checkDelivery() {
    final offered = options.data.value;
    if (offered == null) return;
    final chosen = delivery.value;
    if (chosen != null) {
      if (!isStillOffered(chosen, offered)) dropDelivery();
    } else if (!_preselected) {
      final first = firstChoice(offered);
      if (first == null) return;
      _preselected = true;
      delivery.value = first;
    }
  }

  void dropDelivery() {
    _preselected = true;
    choiceGone.value = true;
    delivery.value = null;
  }

  void chooseDelivery(DeliveryChoice choice) {
    OrderSender.to.pickedDelivery = choice;
    _preselected = true;
    choiceGone.value = false;
    delivery.value = choice;
  }

  void _checkPayment() {
    final settings = Shop.to.settings.data.value;
    if (settings == null) return;
    final chosen = payment.value;
    if (chosen == null || !methodOffered(chosen, settings)) payment.value = firstMethod(settings);
  }

  void choosePayment(PaymentMethod method) {
    OrderSender.to.pickedPayment = method;
    payment.value = method;
  }

  // ── Placing the order ────────────────────────────────────────────────────────────────────────
  /// Places the order and says how it went, also when the customer has left checkout meanwhile:
  /// the request carries on, and they must know whether there is an order.
  Future<void> placeOrder() async {
    if (!ready) return;
    sending.value = true;
    final result = await OrderSender.to.send(
      PlaceOrderBody(
        idempotencyKey: _visitKey,
        addressId: address!.id,
        items: [for (final item in Cart.to.items) item.input],
        delivery: delivery.value!,
        paymentMethod: payment.value!,
        expectedTotal: quoter.current!.total,
      ),
    );
    switch (result) {
      case OrderPlaced(:final order):
        messengerKey.currentState?.hideCurrentSnackBar();
        if (isClosed) {
          return showMessage(
            'Your order is placed. You can see it in Your orders.',
            action: 'Your orders',
            onAction: () => Go.shop(tab: ShopTab.orders),
          );
        }
        OrderController.justPlaced = order.id;
        Go.shop(tab: ShopTab.orders);
        await Go.order(order.id);
      case OrderUnconfirmed():
        if (isClosed) return showUnconfirmed();
        unconfirmed.value = true;
        _afterFailure();
      case OrderRefused(:final problem):
        if (isClosed) return showMessage("Your order wasn't placed. ${problem.message}");
        unconfirmed.value = false;
        showMessage(problem.message);
        _afterFailure();
        if (problem.code == ErrorCode.SLOT_UNAVAILABLE ||
            problem.code == ErrorCode.EXPRESS_UNAVAILABLE) {
          dropDelivery();
        }
    }
  }

  /// Shows what changed: stock and prices, delivery times and fees, or the shop's switches.
  void _afterFailure() {
    sending.value = false;
    refreshAll();
  }

  @override
  void onClose() {
    quoter.close();
    super.onClose();
  }
}
