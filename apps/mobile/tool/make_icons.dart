import 'dart:io';
import 'dart:ui' as ui;

import 'package:ankitmart/core/theme/art/cart_mark.dart';
import 'package:ankitmart/core/theme/festivals.dart';
import 'package:ankitmart/features/splash/splash.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

/// Draws the launcher icon and the splash screen of every festival into android/app/src/main/res, with the same cart as
/// in the app. Run it after changing a festival's drawings or colours:
///
///     flutter test tool/make_icons.dart
///
/// Android cuts the icon to the phone's shape: only a circle of 66 in the middle of 108 is always
/// seen, so everything that matters stays inside it.
void main() => testWidgets('make icons', (tester) async {
  await tester.runAsync(() async {
    final looks = AppLook.values.where((look) => look.isFestival).toList();
    await _write('values/launch_looks.xml', _themesXml(looks));
    await _write('values-v31/launch_looks.xml', _themes31Xml(looks));
    for (final look in looks) {
      await _write('drawable/launch_${_snake(look.name)}.xml', _launchXml(look));
      await _save(
        'drawable-xxhdpi/splash_${_snake(look.name)}.png',
        864,
        288,
        (c) => _splash(c, look),
      );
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

/// The first picture of lib/features/splash/splash.dart: the cart in the middle of 288.
void _splash(Canvas canvas, AppLook look) {
  final mark = CartMark(look: look, width: Splash.cart);
  canvas
    ..save()
    ..translate((288 - mark.width) / 2, (288 - mark.height) / 2);
  CartPainter(
    look,
    const AlwaysStoppedAnimation(0),
    onDark: true,
  ).paint(canvas, Size(mark.width, mark.height));
  canvas.restore();
}

/// Up to Android 11 the splash is the window's background.
String _themesXml(List<AppLook> looks) =>
    '''
<?xml version="1.0" encoding="utf-8"?>
<!-- Made by tool/make_icons.dart. The splash screen of each festival, up to Android 11. -->
<resources>
${[for (final look in looks) '''
    <color name="ground_${_snake(look.name)}">${_hex(look.ground)}</color>
    <style name="LaunchTheme.${look.name}">
        <item name="android:windowBackground">@drawable/launch_${_snake(look.name)}</item>
        <item name="android:statusBarColor">@color/ground_${_snake(look.name)}</item>
    </style>
'''].join()}</resources>
''';

/// Android 12 and later draw it themselves, from a colour and a picture.
String _themes31Xml(List<AppLook> looks) =>
    '''
<?xml version="1.0" encoding="utf-8"?>
<!-- Made by tool/make_icons.dart. The splash screen of each festival, from Android 12. -->
<resources>
${[for (final look in looks) '''
    <style name="LaunchTheme.${look.name}">
        <item name="android:windowBackground">@color/ground_${_snake(look.name)}</item>
        <item name="android:windowSplashScreenBackground">@color/ground_${_snake(look.name)}</item>
        <item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_${_snake(look.name)}</item>
        <item name="android:statusBarColor">@color/ground_${_snake(look.name)}</item>
    </style>
'''].join()}</resources>
''';

String _launchXml(AppLook look) =>
    '''
<?xml version="1.0" encoding="utf-8"?>
<!-- Made by tool/make_icons.dart. -->
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/ground_${_snake(look.name)}" />
    <item
        android:width="288dp"
        android:height="288dp"
        android:drawable="@drawable/splash_${_snake(look.name)}"
        android:gravity="center" />
</layer-list>
''';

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
