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
  const AnkitMartApp({super.key});

  @override
  Widget build(BuildContext context) => GetMaterialApp(
    title: 'AnkitMart',
    debugShowCheckedModeBanner: false,
    scaffoldMessengerKey: messengerKey,
    theme: buildTheme(LookController.to.look.value.colors),
    themeMode: ThemeMode.light,
    builder: (context, child) => Splash(child: child!),
    defaultTransition: Transition.cupertino,
    // Admin mode replaces the shop while the admin is logged in.
    home: Obx(() => adminApi.session.loggedIn.value ? const AdminHome() : const ShopShell()),
  );
}
