import 'dart:ui' as ui;

import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/core/theme/festive_art.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../fakes/contrast.dart';
import '../../helpers.dart';

const _header = Size(392, 206);

Widget _page(AppLook look, {bool still = false, bool hidden = false}) => MediaQuery(
  data: MediaQueryData(disableAnimations: still, padding: const EdgeInsets.only(top: 28)),
  child: TickerMode(
    enabled: !hidden,
    child: Align(
      alignment: Alignment.topLeft,
      child: RepaintBoundary(
        key: const Key('header'),
        child: FestiveHeader(
          look: look,
          child: SizedBox.fromSize(size: _header),
        ),
      ),
    ),
  ),
);

void main() {
  for (final look in AppLook.values) {
    testWidgets('${look.label}: text in the header stays readable', (tester) async {
      await startTest();
      await pumpPage(tester, _page(look));
      await tester.pump(const Duration(seconds: 2));
      final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const Key('header')));
      final pixels = await tester.runAsync(() async {
        final image = await boundary.toImage();
        return (await image.toByteData(format: ui.ImageByteFormat.rawStraightRgba))!;
      });
      var readable = 0, all = 0;
      for (var y = 40; y < _header.height; y += 2) {
        for (var x = 0; x < _header.width; x += 2) {
          // The delivery area is written across the first row, the shop's logo is on the left.
          if (y > 84 && x > _header.width * 0.55) continue;
          final i = (y * _header.width.toInt() + x) * 4;
          final color = Color.fromARGB(
            255,
            pixels!.getUint8(i),
            pixels.getUint8(i + 1),
            pixels.getUint8(i + 2),
          );
          all++;
          if (contrast(look.colors.onHeader, color) >= 4.5) readable++;
        }
      }
      expect(readable / all, greaterThan(0.96));
      await tester.pumpWidget(const SizedBox());
    });
  }

  testWidgets('moves only when it may and is seen', (tester) async {
    /// Whether something wants to be drawn again by itself.
    Future<bool> moving() async {
      await tester.pump(const Duration(seconds: 1));
      await tester.binding.delayed(const Duration(milliseconds: 100));
      return tester.binding.hasScheduledFrame;
    }

    await startTest();
    await pumpPage(tester, _page(AppLook.diwali));
    expect(await moving(), isTrue);
    for (final page in [
      _page(AppLook.diwali, still: true),
      _page(AppLook.diwali, hidden: true),
      _page(AppLook.classic),
    ]) {
      await pumpPage(tester, page);
      expect(await moving(), isFalse);
    }
  });

  testWidgets('classic has no strip between sections, festivals do', (tester) async {
    await startTest();
    await pumpPage(
      tester,
      const Column(
        children: [
          FestiveDivider(key: Key('classic'), look: AppLook.classic),
          FestiveDivider(key: Key('holi'), look: AppLook.holi),
        ],
      ),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(tester.getSize(find.byKey(const Key('classic'))).height, 0);
    expect(tester.getSize(find.byKey(const Key('holi'))).height, greaterThan(20));
  });
}
