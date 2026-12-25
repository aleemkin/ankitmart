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
    settings.load();
    ever(AppResume.to.count, (_) => settings.load());
    ever(shopApi.session.loggedIn, (loggedIn) => loggedIn ? me.load() : me.reset());
    if (shopApi.session.loggedIn.value) me.load();
  }
}
