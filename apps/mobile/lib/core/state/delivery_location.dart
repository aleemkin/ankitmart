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
  Worker? _onResume;

  String? get pincode => area.value?.pincode;

  @override
  void onInit() {
    super.onInit();
    area.value = _store.read(_key, (json) {
      final saved = json as Map<String, dynamic>;
      final pincode = saved['pincode'] as String;
      return _pincode.hasMatch(pincode) ? (pincode: pincode, area: saved['area'] as String) : null;
    });
    _onResume = ever(AppResume.to.count, (_) => check());
    unawaited(check());
  }

  @override
  void onClose() {
    _onResume?.dispose();
    super.onClose();
  }

  void choose(String pincode, String areaName) {
    area.value = (pincode: pincode, area: areaName);
    unawaited(_store.write(_key, {'pincode': pincode, 'area': areaName}));
  }

  /// The shop stopped delivering there: the app asks for another location.
  void clear() {
    area.value = null;
    unawaited(_store.write(_key, null));
  }

  /// Forgets the chosen area if the shop has stopped delivering there. When the API can't be asked,
  /// it's kept. Runs by itself when the app starts and when the customer returns to it.
  Future<void> check() async {
    final code = pincode;
    if (code == null || adminApi.session.loggedIn.value) return;
    try {
      final result = await call(() => shopApi.catalog.pincodesCheckCodeGet(code: code));
      if (result.serviceable || pincode != code) return;
    } on ApiProblem {
      return;
    }
    clear();
    _tell("We're not delivering to $code right now. Please choose another location.");
  }

  /// The answer can come before the first screen is there to show it on.
  void _tell(String text) {
    if (messengerKey.currentState != null) return showMessage(text);
    WidgetsBinding.instance.addPostFrameCallback((_) => _tell(text));
  }
}
