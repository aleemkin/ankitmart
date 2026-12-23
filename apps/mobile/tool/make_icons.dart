import 'dart:io';
import 'dart:ui' as ui;

import 'package:ankitmart/core/theme/art/cart_mark.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

/// Draws the launcher icon of every festival into android/app/src/main/res, with the same cart as
/// in the app. Run it after changing a festival's drawings or colours:
///
///     flutter test tool/make_icons.dart
///
/// Android cuts the icon to the phone's shape: only a circle of 66 in the middle of 108 is always
/// seen, so everything that matters stays inside it.
void main() => testWidgets('make icons', (tester) async {
  await tester.runAsync(() async {
    for (final look in AppLook.values.where((look) => look.isFestival)) {
      final name = 'ic_${_snake(look.name)}';
      await _write('drawable/${name}_background.xml', _backXml(look));
      await _write('mipmap-anydpi-v26/$name.xml', _iconXml(name));
      await _save('drawable-xxxhdpi/${name}_foreground.png', 432, 108, (c) => _front(c, look));
      // Android 7 has no shapes of its own: the middle 72, with round corners.
      await _save('mipmap-xxxhdpi/$name.png', 192, 72, (c) {
        c
          ..clipRRect(RRect.fromLTRBR(3, 3, 69, 69, const Radius.circular(15)))
          ..translate(-18, -18);
        _back(c, look);
        _front(c, look);
      });
    }
  });
});

const _middle = Offset(54, 54);

void _back(Canvas canvas, AppLook look) {
  final c = look.colors;
  canvas.drawRect(
    const Rect.fromLTWH(0, 0, 108, 108),
    Paint()
      ..shader = ui.Gradient.linear(const Offset(20, 10), const Offset(88, 98), [
        c.header.first,
        c.header.last,
      ]),
  );
}

void _front(Canvas canvas, AppLook look) {
  const width = 54.0;
  canvas
    ..save()
    // The speed lines weigh less than the basket, so the middle of the cart is a little to the left.
    ..translate(_middle.dx - width / 2 - 2.5, 49);
  CartPainter(
    look,
    const AlwaysStoppedAnimation(0),
    onDark: true,
    load: 1.55,
  ).paint(canvas, const Size(width, width * 0.54));
  canvas.restore();
}

/// The same as [_back], as a gradient that Android draws itself.
String _backXml(AppLook look) =>
    '''
<?xml version="1.0" encoding="utf-8"?>
<!-- Made by tool/make_icons.dart. -->
<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <gradient
        android:angle="315"
        android:startColor="${_hex(look.colors.header.first)}"
        android:endColor="${_hex(look.colors.header.last)}" />
</shape>
''';

String _iconXml(String name) =>
    '''
<?xml version="1.0" encoding="utf-8"?>
<!-- Made by tool/make_icons.dart. -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/${name}_background" />
    <foreground android:drawable="@drawable/${name}_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
''';

String _hex(Color color) =>
    '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0').toUpperCase()}';

Future<void> _write(String path, String text) =>
    File('android/app/src/main/res/$path').writeAsString(text);

String _snake(String name) =>
    name.replaceAllMapped(RegExp('[A-Z]'), (match) => '_${match[0]!.toLowerCase()}');

Future<void> _save(String path, int pixels, double units, void Function(Canvas) draw) async {
  final recorder = ui.PictureRecorder();
  final canvas = Canvas(recorder)..scale(pixels / units);
  draw(canvas);
  final image = await recorder.endRecording().toImage(pixels, pixels);
  final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
  final file = File('android/app/src/main/res/$path');
  await file.parent.create(recursive: true);
  await file.writeAsBytes(bytes!.buffer.asUint8List());
}
