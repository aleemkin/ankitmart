import 'package:ankitmart/app.dart';
import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/theme/admin_theme.dart';
import 'package:ankitmart/core/theme/app_colors.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart/features/admin/admin_home.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fakes/admin.dart';

void main() {
  testWidgets('admin mode looks the same during a festival, the shop does not', (tester) async {
    await startAdmin();
    LookController.to.look.value = AppLook.diwali;
    await tester.pumpWidget(AnkitMartApp(ready: Future.value()));
    for (var i = 0; i < 20; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    AppColors colorsOf(Type page) => tester.element(find.byType(page, skipOffstage: false)).colors;
    expect(colorsOf(AdminHome).primary, adminColors.primary);
    expect(colorsOf(AdminHome).background, adminColors.background);

    await adminApi.session.clear();
    for (var i = 0; i < 10; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    // The admin login is open over it.
    expect(colorsOf(ShopShell).primary, AppLook.diwali.colors.primary);
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 1));
  });
}
