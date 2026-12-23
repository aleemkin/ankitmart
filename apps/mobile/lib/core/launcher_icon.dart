import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import '../features/shop/layout/shop_shell.dart';
import 'api.dart';
import 'native.dart';
import 'theme/look_controller.dart';

/// Gives the app's icon on the phone's home screen the look the app wears.
///
/// Android closes the app when its icon changes, so it's done when the customer leaves the app from
/// the home page, where nothing can be lost. It's never done when they leave for a UPI app, or from
/// the cart, a form or an order, nor in admin mode, which may be sharing its location.
class LauncherIcon extends GetxService with WidgetsBindingObserver {
  @override
  void onInit() {
    super.onInit();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void onClose() {
    WidgetsBinding.instance.removeObserver(this);
    super.onClose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.paused) return;
    final onHomePage =
        !adminApi.session.loggedIn.value &&
        ShopShell.tab.value == ShopTab.home &&
        !(Get.key.currentState?.canPop() ?? true);
    // The same look again changes nothing.
    if (onHomePage) unawaited(Native.showIcon(LookController.to.look.value.name));
  }
}
