import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'core/api.dart';
import 'core/cart.dart';
import 'core/delivery_location.dart';
import 'core/firebase.dart';
import 'core/launcher_icon.dart';
import 'core/push.dart';
import 'core/resource.dart';
import 'core/session.dart';
import 'core/shop.dart';
import 'core/store.dart';
import 'core/theme/look_controller.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await startFirebase();
  await startServices(Store(await SharedPreferences.getInstance()));
  runApp(const AnkitMartApp());
}

/// Everything that lives as long as the app. Tests call it too, after setting mock storage values.
Future<void> startServices(Store store, {Api? shop, Api? admin}) async {
  shopApi = shop ?? Api(Session.customer());
  adminApi = admin ?? Api(Session.admin());
  await Future.wait([shopApi.session.restore(), adminApi.session.restore()]);
  Get
    ..put(store, permanent: true)
    ..put(AppResume(), permanent: true)
    ..put(LookController(store), permanent: true)
    ..put(LauncherIcon(), permanent: true)
    ..put(Cart(store), permanent: true)
    ..put(DeliveryLocation(store), permanent: true)
    ..put(Push(), permanent: true)
    ..put(Shop(), permanent: true);
}
