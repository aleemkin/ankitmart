import 'dart:async';

import 'package:get/get.dart';

import 'store.dart';

/// Where the customer wants delivery: a pincode the shop delivers to.
typedef DeliveryArea = ({String pincode, String area});

/// The chosen delivery location, kept on this phone. Products are listed for its pincode.
class DeliveryLocation extends GetxService {
  DeliveryLocation(this._store);

  static DeliveryLocation get to => Get.find();
  static const _key = 'location';

  final Store _store;
  final area = Rxn<DeliveryArea>();

  String? get pincode => area.value?.pincode;

  @override
  void onInit() {
    super.onInit();
    area.value = _store.read(_key, (json) {
      final saved = json as Map<String, dynamic>;
      return (pincode: saved['pincode'] as String, area: saved['area'] as String);
    });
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
}
