import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../api/api.dart';
import '../api/resource.dart';
import '../theme/look_controller.dart';

/// What the whole shop shares: its settings (fees, phone, open or closed) and the logged-in customer.
class Shop extends GetxService {
  static Shop get to => Get.find();

  final settings = Resource<Settings>(() => call(shopApi.catalog.settingsPublicGet));
  final me = Resource<Me>(() => call(shopApi.account.meGet));

  /// Why a UTR number wasn't taken, by order, when it was paid at the door meanwhile. Here, so that
  /// it's still on the order's page when they come back to it.
  final refusedUtrs = <String, String>{}.obs;

  /// The delivery times on offer. Only [noSlots] is read from them: checkout loads its own.
  final _slots = Resource<DeliveryOptions>(() => call(shopApi.catalog.slotsGet));

  /// The shop has switched off every delivery slot. False while that isn't known: today's slots
  /// close as the day goes on, but tomorrow always has them all.
  bool get noSlots => _slots.data.value?.days.every((day) => day.slots.isEmpty) ?? false;

  /// The number for "Call the shop", or null while the admin hasn't set one.
  String? get phone {
    final phone = settings.data.value?.shopPhone ?? '';
    return phone.isEmpty ? null : phone;
  }

  bool get storeClosed => settings.data.value?.storeOpen == false;

  @override
  void onInit() {
    super.onInit();
    ever(settings.data, (settings) {
      if (settings != null) LookController.to.choose(settings.appTheme);
    });
    load();
    ever(AppResume.to.count, (_) => load());
    ever(shopApi.session.loggedIn, (loggedIn) => loggedIn ? me.load() : me.reset());
  }

  /// Loads what may have changed, and the customer if that didn't work before.
  Future<void> load() => Future.wait([
    settings.load(),
    _slots.load(),
    if (shopApi.session.loggedIn.value && me.data.value == null) me.load(),
  ]);
}
