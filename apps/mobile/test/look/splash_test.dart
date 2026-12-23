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
      await pumpPage(tester, const Splash(child: Scaffold(body: TextField())));
      final page = tester.state(find.byType(TextField));
      await tester.pump(const Duration(milliseconds: 800));
      expect(find.text('Ankitmart'), findsOneWidget);
      await tester.pump(const Duration(seconds: 1));
      await tester.pump();
      expect(find.text('Ankitmart'), findsNothing);
      expect(tester.state(find.byType(TextField)), same(page));
    });
  }

  testWidgets('with animations off there is no splash', (tester) async {
    await startTest();
    await pumpPage(
      tester,
      const MediaQuery(
        data: MediaQueryData(disableAnimations: true),
        child: Splash(child: Text('page')),
      ),
    );
    expect(find.text('Ankitmart'), findsNothing);
    expect(find.text('page'), findsOneWidget);
    await tester.pump(const Duration(seconds: 1));
  });
}
