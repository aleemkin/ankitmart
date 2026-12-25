import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'core/api/api.dart';
import 'core/api/resource.dart';
import 'core/api/session.dart';
import 'core/device/firebase.dart';
import 'core/device/push.dart';
import 'core/state/cart.dart';
import 'core/state/delivery_location.dart';
import 'core/state/shop.dart';
import 'core/state/store.dart';
import 'core/theme/look_controller.dart';
import 'features/shop/layout/launcher_icon.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final store = Store(await SharedPreferences.getInstance());
  Get.put(LookController(store), permanent: true);
  // The opening needs only the saved look, so it shows at once. Firebase and the phone's secure
  // storage are slow to start; they do it behind the opening, beside each other.
  final ready = startServices(store, firebase: startFirebase());
  runApp(AnkitMartApp(ready: ready));
}

/// Everything that lives as long as the app. Tests call it too, after setting mock storage values.
Future<void> startServices(Store store, {Api? shop, Api? admin, Future<void>? firebase}) async {
  shopApi = shop ?? Api(Session.customer());
  adminApi = admin ?? Api(Session.admin());
  await Future.wait([shopApi.session.restore(), adminApi.session.restore(), ?firebase]);
  if (!Get.isRegistered<LookController>()) Get.put(LookController(store), permanent: true);
  Get
    ..put(store, permanent: true)
    ..put(AppResume(), permanent: true)
    ..put(LauncherIcon(), permanent: true)
    ..put(Cart(store), permanent: true)
    ..put(DeliveryLocation(store), permanent: true)
    ..put(Push(), permanent: true)
    ..put(Shop(), permanent: true);
}
