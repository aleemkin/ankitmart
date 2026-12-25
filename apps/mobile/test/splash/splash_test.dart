import 'dart:async';

import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart/features/splash/splash.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers.dart';

void main() {
  for (final look in AppLook.values) {
    testWidgets('${look.label}: the splash ends by itself and leaves the page as it was', (
      tester,
    ) async {
      await startTest();
      LookController.to.look.value = look;
      await pumpPage(
        tester,
        Splash(
          ready: Future.value(),
          child: const Scaffold(body: TextField()),
        ),
      );
      final page = tester.state(find.byType(TextField));
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Ankitmart'), findsOneWidget);
      // Gone within a second when the app is ready: nobody should wait for the animation.
      for (var i = 0; i < 6; i++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(find.text('Ankitmart'), findsNothing);
      expect(tester.state(find.byType(TextField)), same(page));
    });
  }

  testWidgets('with animations off there is no splash', (tester) async {
    await startTest();
    await pumpPage(
      tester,
      MediaQuery(
        data: const MediaQueryData(disableAnimations: true),
        child: Splash(ready: Future.value(), child: const Text('page')),
      ),
    );
    await tester.pump();
    expect(find.text('Ankitmart'), findsNothing);
    expect(find.text('page'), findsOneWidget);
    await tester.pump(const Duration(seconds: 1));
  });

  testWidgets('on a slow phone the opening stays until the app is ready', (tester) async {
    await startTest();
    final ready = Completer<void>();
    await pumpPage(tester, Splash(ready: ready.future, child: const Text('page')));
    await tester.pump(const Duration(seconds: 2));
    await tester.pump(const Duration(seconds: 5));
    expect(find.text('Ankitmart'), findsOneWidget);
    ready.complete();
    for (var i = 0; i < 4; i++) {
      await tester.pump(const Duration(milliseconds: 600));
    }
    expect(find.text('Ankitmart'), findsNothing);
  });
}
