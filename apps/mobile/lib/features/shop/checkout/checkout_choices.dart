import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/state/shop.dart';
import '../../../core/widgets/feedback.dart';
import '../../../go.dart';
import 'offers.dart';
import 'order_sender.dart';
import 'sent_order.dart';

/// What's chosen at checkout: where to, when, and how to pay. Something the customer chose that
/// isn't there any more is never swapped for something else: they choose again.
mixin CheckoutChoices on GetxController {
  final addresses = Resource<AddressList>(() => call(shopApi.account.addressesGet));
  final options = Resource<DeliveryOptions>(() => call(shopApi.catalog.slotsGet));

  final addressId = RxnString();

  /// The chosen address was deleted, such as on another device.
  final addressGone = false.obs;

  final delivery = Rxn<DeliveryChoice>();

  /// The chosen time isn't offered any more.
  final choiceGone = false.obs;

  final payment = Rxn<PaymentMethod>();

  /// The way of paying that the customer picked and that was switched off.
  final paymentGone = Rxn<PaymentMethod>();

  /// Why the last try was refused. It stays until the customer does something about it.
  final refused = RxnString();

  late bool _preselected;
  String? _shownFor;

  static Picks get _picked => OrderSender.to.picks;

  Address? get address =>
      addresses.data.value?.items.firstWhereOrNull((a) => a.id == addressId.value);

  void startChoices() {
    delivery.value = _picked.delivery;
    _preselected = delivery.value != null;
    checkPayment();
  }

  // ── Address ──────────────────────────────────────────────────────────────────────────────────
  /// Starts with an address when checkout opens, and notices when the chosen one is gone.
  void checkAddress() {
    final all = addresses.data.value?.items;
    if (all == null) return;
    bool has(String? id) => all.any((a) => a.id == id);
    if (!addressGone.value && !has(addressId.value)) {
      final picked = _picked.addressId;
      final deletedMeanwhile =
          picked != null && !has(picked) && !has(DeliveryLocation.to.addressId.value);
      addressGone.value = addressId.value != null || deletedMeanwhile;
      addressId.value = addressGone.value ? null : _firstAddress(all)?.id;
    }
    addressChanged();
  }

  /// The one tapped in the location sheet, else the one picked or sent before, else one in the area
  /// the customer shops in.
  Address? _firstAddress(List<Address> all) {
    final location = DeliveryLocation.to;
    final Picks(:addressId, :area) = _picked;
    final picked = all.firstWhereOrNull((a) => a.id == addressId);
    // The shop may not have followed to its area yet, such as without internet.
    final sameArea = [picked?.pincode, area].contains(location.pincode);
    final here = [
      for (final a in all)
        if (a.pincode == location.pincode) a,
    ];
    return here.firstWhereOrNull((a) => a.id == location.addressId.value) ??
        (sameArea ? picked : null) ??
        here.firstWhereOrNull((a) => a.isDefault) ??
        here.firstOrNull ??
        picked ??
        all.firstWhereOrNull((a) => a.isDefault) ??
        all.firstOrNull;
  }

  void chooseAddress(String id) {
    OrderSender.to.pick(Picks(addressId: id, area: DeliveryLocation.to.pincode));
    // Picked later than the one in the location sheet, so it counts instead.
    DeliveryLocation.to.forgetAddress();
    refused.value = null;
    addressGone.value = false;
    addressId.value = id;
  }

  /// The shop then shows products for the address the customer is ordering to.
  void addressChanged() {
    final pincode = address?.pincode;
    if (pincode == null || pincode == _shownFor) return;
    _shownFor = pincode;
    if (DeliveryLocation.to.pincode != pincode) unawaited(_shopAt(pincode));
  }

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
    chooseAddress(saved);
  }

  // ── Delivery ─────────────────────────────────────────────────────────────────────────────────
  /// The first slot until the customer picks one. When the chosen one closes or its time changes,
  /// it's never swapped for another, or for Express, which can cost extra.
  void checkDelivery() {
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
    OrderSender.to.pick(Picks(delivery: choice));
    _preselected = true;
    refused.value = null;
    choiceGone.value = false;
    delivery.value = choice;
  }

  // ── Payment ──────────────────────────────────────────────────────────────────────────────────
  /// UPI when the shop takes it, until the customer picks.
  void checkPayment() {
    final settings = Shop.to.settings.data.value;
    if (settings == null) return;
    PaymentMethod? offered(PaymentMethod? method) =>
        method != null && methodOffered(method, settings) ? method : null;
    final picked = _picked.payment;
    paymentGone.value = offered(picked) == null ? picked : null;
    payment.value = picked == null
        ? offered(payment.value) ?? firstMethod(settings)
        : offered(picked);
  }

  void choosePayment(PaymentMethod method) {
    OrderSender.to.pick(Picks(payment: method));
    refused.value = null;
    checkPayment();
  }
}
