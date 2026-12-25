import 'package:ankitmart/core/widgets/floating_nav_bar.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/catalog.dart';
import '../../helpers.dart';

void main() {
  setUp(() => ShopShell.tab.value = ShopTab.home);
  tearDown(() => ShopShell.tab.value = ShopTab.home);

  Future<void> open(WidgetTester tester) async {
    final fakes = await startTest(prefs: fort);
    fakes
      ..banners([])
      ..categories([for (var i = 0; i < 24; i++) categoryJson('Kind $i')]);
    for (var i = 0; i < 24; i++) {
      fakes.products(pageJson(['Rice $i']), category: 'kind-$i');
    }
    await pumpPage(tester, const ShopShell(), size: const Size(360, 640));
    await settle(tester);
  }

  testWidgets('the tabs change the page and have names for screen readers', (tester) async {
    final semantics = tester.ensureSemantics();
    await open(tester);
    for (final tab in ShopTab.values.reversed) {
      await tester.tap(find.byKey(ValueKey(tab)));
      await settle(tester);
      expect(ShopShell.tab.value, tab);
      final bar = find.byType(FloatingNavBar);
      for (final other in ShopTab.values) {
        expect(
          tester.getSemantics(
            find.descendant(of: bar, matching: find.bySemanticsLabel(other.label)),
          ),
          isSemantics(
            label: other.label,
            isButton: true,
            isSelected: other == tab,
            hasTapAction: true,
          ),
        );
      }
    }
    semantics.dispose();
  });

  testWidgets('sliding a finger along the bar opens the tab it is lifted on', (tester) async {
    await open(tester);
    Offset at(ShopTab tab) => tester.getCenter(find.byKey(ValueKey(tab)));
    final finger = await tester.startGesture(at(ShopTab.home));
    for (final tab in [ShopTab.categories, ShopTab.orders, ShopTab.account]) {
      await finger.moveTo(at(tab));
      await settle(tester);
      // The highlight follows, but the page waits for the finger.
      expect(find.byIcon(tab.selectedIcon!), findsWidgets);
      expect(ShopShell.tab.value, ShopTab.home);
    }
    await finger.moveTo(at(ShopTab.orders));
    await finger.up();
    await settle(tester);
    expect(ShopShell.tab.value, ShopTab.orders);

    // Past the end of the bar it stays on the last tab.
    await tester.dragFrom(at(ShopTab.orders), const Offset(-400, 0));
    await settle(tester);
    expect(ShopShell.tab.value, ShopTab.home);
  });

  testWidgets('the end of a page scrolls clear of the bar', (tester) async {
    await open(tester);
    final bar = find.descendant(
      of: find.byType(FloatingNavBar),
      matching: find.byType(BackdropFilter),
    );
    for (final (tab, last) in [
      (ShopTab.categories, find.text('Kind 23')),
      (ShopTab.account, find.text('Shop admin login')),
    ]) {
      ShopShell.tab.value = tab;
      await settle(tester);
      for (var i = 0; i < 4; i++) {
        await tester.dragFrom(const Offset(180, 450), const Offset(0, -1500));
        await settle(tester);
      }
      expect(tester.getBottomLeft(last.last).dy, lessThan(tester.getTopLeft(bar).dy));
    }
  });
}

Future<void> settle(WidgetTester tester) async {
  for (var i = 0; i < 6; i++) {
    await tester.pump(const Duration(milliseconds: 120));
  }
}
