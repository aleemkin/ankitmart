import 'package:flutter/material.dart';
import 'package:get/get.dart';

import 'core/api.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/look_controller.dart';
import 'core/widgets/feedback.dart';
import 'features/admin/admin_home.dart';
import 'features/shop/layout/shop_shell.dart';
import 'features/splash/splash.dart';

class AnkitMartApp extends StatelessWidget {
  const AnkitMartApp({super.key, required this.ready});

  /// The app's services have started (main.dart). Until then there's only the opening.
  final Future<void> ready;

  @override
  Widget build(BuildContext context) => GetMaterialApp(
    title: 'AnkitMart',
    debugShowCheckedModeBanner: false,
    scaffoldMessengerKey: messengerKey,
    theme: buildTheme(LookController.to.look.value.colors),
    themeMode: ThemeMode.light,
    builder: (context, child) => Splash(ready: ready, child: child!),
    defaultTransition: Transition.cupertino,
    home: FutureBuilder<void>(
      future: ready,
      builder: (_, services) => services.connectionState != ConnectionState.done
          ? const Scaffold()
          // Admin mode replaces the shop while the admin is logged in.
          : Obx(() => adminApi.session.loggedIn.value ? const AdminHome() : const ShopShell()),
    ),
  );
}
