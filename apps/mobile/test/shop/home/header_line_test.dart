import 'package:ankitmart/core/theme/art/cart_mark.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/features/shop/home/home_header.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../helpers.dart';

void main() {
  for (final look in [AppLook.classic, AppLook.diwali]) {
    testWidgets('${look.label}: the cart, the name and the pincode stand on one line', (
      tester,
    ) async {
      await startTest(prefs: {'location': '{"pincode":"400001","area":"Fort"}'});
      await pumpPage(
        tester,
        CustomScrollView(
          slivers: [
            SliverPersistentHeader(
              delegate: HomeHeader(inset: 28, text: TextScaler.noScaling, look: look),
            ),
          ],
        ),
      );
      double line(String text) {
        final rich = tester.widget<RichText>(
          find.descendant(of: find.text(text), matching: find.byType(RichText)),
        );
        final painter = TextPainter(text: rich.text, textDirection: TextDirection.ltr)..layout();
        return tester.getTopLeft(find.text(text)).dy +
            painter.computeDistanceToActualBaseline(TextBaseline.alphabetic);
      }

      final name = line('Ankitmart');
      expect(line('400001'), moreOrLessEquals(name, epsilon: 0.5));
      expect(tester.getRect(find.byType(CartMark)).bottom, moreOrLessEquals(name, epsilon: 0.5));
      await tester.pump(const Duration(seconds: 1));
      await tester.pumpWidget(const SizedBox());
    });
  }
}
