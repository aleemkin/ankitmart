import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import '../api/api.dart';
import '../api/resource.dart';
import '../widgets/feedback.dart';
import 'store.dart';

/// Where the customer wants delivery: a pincode the shop delivers to.
typedef DeliveryArea = ({String pincode, String area});

/// The chosen delivery location, kept on this phone. Products are listed for its pincode.
class DeliveryLocation extends GetxService {
  DeliveryLocation(this._store);

  static DeliveryLocation get to => Get.find();
  static const _key = 'location';
  static final _pincode = RegExp(r'^[1-9]\d{5}$');

  final Store _store;
  final area = Rxn<DeliveryArea>();

  /// The pincode by itself. Pages follow this one to load products for another area: it stays the
  /// same when the shop only renames the area.
  final code = RxnString();

  /// The saved address the customer tapped to choose the area. Checkout then starts with that one.
  final addressId = RxnString();
  Worker? _onResume;

  String? get pincode => code.value;

  @override
  void onInit() {
    super.onInit();
    final saved = _store.read(_key, (json) => json as Map<String, dynamic>);
    if (saved case {'pincode': final String pincode, 'area': final String name}
        when _pincode.hasMatch(pincode)) {
      area.value = (pincode: pincode, area: name);
      final address = saved['addressId'];
      if (address is String) addressId.value = address;
    }
    code.value = area.value?.pincode;
    _onResume = ever(AppResume.to.count, (_) => check());
    unawaited(check());
  }

  @override
  void onClose() {
    _onResume?.dispose();
    super.onClose();
  }

  void choose(String pincode, String areaName, {String? addressId}) {
    area.value = (pincode: pincode, area: areaName);
    this.addressId.value = addressId;
    code.value = pincode;
    _save();
  }

  /// Keeps the area, but no longer the address it was chosen with.
  void forgetAddress() {
    if (addressId.value == null) return;
    addressId.value = null;
    _save();
  }

  /// The shop stopped delivering there: the app asks for another location.
  void clear() {
    area.value = null;
    addressId.value = null;
    code.value = null;
    _save();
  }

  void _save() {
    final area = this.area.value;
    unawaited(
      _store.write(
        _key,
        area == null
            ? null
            : {'pincode': area.pincode, 'area': area.area, 'addressId': ?addressId.value},
      ),
    );
  }

  /// Forgets the chosen area if the shop has stopped delivering there, and takes over its new name
  /// if the shop has renamed it. When the API can't be asked, everything is kept. Runs by itself when the app starts and when the customer returns to it.
  Future<void> check() async {
    final asked = pincode;
    if (asked == null || adminApi.session.loggedIn.value) return;
    try {
      final result = await call(() => shopApi.catalog.pincodesCheckCodeGet(code: asked));
      if (pincode != asked) return;
      if (result.serviceable) {
        final name = result.area ?? '';
        if (name.isEmpty || name == area.value?.area) return;
        area.value = (pincode: asked, area: name);
        return _save();
      }
    } on ApiProblem {
      return;
    }
    clear();
    _tell("We're not delivering to $asked right now. Please choose another location.");
  }

  /// The answer can come before the first screen is there to show it on.
  void _tell(String text) {
    if (messengerKey.currentState != null) return showMessage(text);
    WidgetsBinding.instance.addPostFrameCallback((_) => _tell(text));
  }
}
