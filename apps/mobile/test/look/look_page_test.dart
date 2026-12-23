import 'dart:async';

import 'package:ankitmart/core/store.dart';
import 'package:ankitmart/core/theme/app_colors.dart';
import 'package:ankitmart/core/theme/app_theme.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart/features/shop/theme_picker/look_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../helpers.dart';

/// Starts the app as if today were [today].
Future<void> _start(DateTime today) async {
  await startTest();
  await Get.delete<LookController>(force: true);
  Get.put(LookController(Store(await SharedPreferences.getInstance()), now: () => today));
}

void main() {
  testWidgets('says what is on today and what comes next', (tester) async {
    // 20:00 UTC on 16 March is already 17 March in India, when Holi's look starts.
    await _start(DateTime.utc(2027, 3, 16, 20));
    await pumpPage(tester, const LookPage());
    await tester.pump(const Duration(seconds: 1));
    expect(find.textContaining('Today: Holi'), findsOneWidget);
    expect(find.textContaining('Next: Ganesh Chaturthi, 4 Sep 2027'), findsOneWidget);
  });

  testWidgets('a tap changes the whole app, pages below too, and is remembered', (tester) async {
    await _start(DateTime.utc(2026, 12, 23));
    late Color below;
    await pumpPage(
      tester,
      Builder(
        builder: (context) {
          below = context.colors.primary;
          return const Scaffold();
        },
      ),
    );
    unawaited(Get.to<void>(() => const LookPage()));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));

    await tester.tap(find.text('Holi'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(LookController.to.choice.value, AppLook.holi);
    expect(tester.element(find.byType(LookPage)).colors.primary, AppLook.holi.colors.primary);
    Get.back<void>();
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(below, AppLook.holi.colors.primary);

    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getString('look'), '"holi"');
    LookController.to.choose(null);
    expect(LookController.to.look.value, AppLook.classic);
    expect(prefs.getString('look'), isNull);
  });

  testWidgets('fits a small phone with large text', (tester) async {
    await _start(DateTime.utc(2026, 12, 23));
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await pumpPage(tester, const LookPage(), size: const Size(360, 1300));
    await tester.pump(const Duration(seconds: 1));
    expect(tester.takeException(), isNull);
    expect(find.text('Diwali'), findsOneWidget);
  });

  test('every look makes a theme with its own colours', () {
    for (final look in AppLook.values) {
      final theme = buildTheme(look.colors);
      expect(theme.extension<AppColors>(), look.colors);
      expect(theme.navigationBarTheme.indicatorColor, look.colors.soft);
    }
  });
}
