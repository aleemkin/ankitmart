import 'dart:async';

import 'package:ankitmart/core/device/native.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:ankitmart_api/ankitmart_api.dart' show AppTheme;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

import '../../helpers.dart';

void main() {
  final icons = <Object?>[];

  Future<void> leave(WidgetTester tester) async {
    for (final state in const [
      AppLifecycleState.inactive,
      AppLifecycleState.hidden,
      AppLifecycleState.paused,
      AppLifecycleState.hidden,
      AppLifecycleState.inactive,
      AppLifecycleState.resumed,
    ]) {
      tester.binding.handleAppLifecycleStateChanged(state);
    }
    await tester.pump(const Duration(seconds: 1));
  }

  testWidgets('the icon changes only when the customer leaves from the home page', (tester) async {
    await startTest();
    icons.clear();
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(Native.channel, (call) async {
      if (call.method == 'showIcon') icons.add(call.arguments);
      return true;
    });
    addTearDown(() => ShopShell.tab.value = ShopTab.home);
    await pumpPage(tester, const Scaffold(body: Text('home')));
    LookController.to.choose(AppTheme.diwali);

    ShopShell.tab.value = ShopTab.orders;
    await leave(tester);
    expect(icons, isEmpty, reason: 'on another tab');

    ShopShell.tab.value = ShopTab.home;
    unawaited(Get.to<void>(() => const Scaffold(body: Text('checkout'))));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await leave(tester);
    expect(icons, isEmpty, reason: 'on a page above the home page, such as for a UPI payment');

    Get.back<void>();
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await leave(tester);
    expect(icons, ['diwali']);
  });

  testWidgets('not in admin mode', (tester) async {
    await startTest();
    icons.clear();
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(Native.channel, (call) async {
      if (call.method == 'showIcon') icons.add(call.arguments);
      return true;
    });
    await pumpPage(tester, const Scaffold(body: Text('deliveries')));
    await adminLogin();
    await leave(tester);
    expect(icons, isEmpty);
  });
}
