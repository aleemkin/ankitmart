import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

/// Drawings kept as pictures. A garland or a lantern is hundreds of shapes, and the phone would work
/// them out again for every frame, also when nothing in them moves. Here each is drawn once, and
/// after that only placed, turned or faded, which costs next to nothing.
abstract final class Sprites {
  static final _pictures = <Object, ui.Image>{};
  static const _most = 90;

  /// Puts the drawing called [key] on the [canvas]. [draw] makes it the first time, inside [box].
  /// [density] is how many pixels each unit gets: about 3 for something shown at its own size.
  static void draw(
    Canvas canvas,
    Object key,
    Rect box,
    void Function(Canvas canvas) draw, {
    double density = 3,
    double alpha = 1,
  }) {
    if (alpha <= 0 || box.isEmpty) return;
    var picture = _pictures.remove(key);
    if (picture == null) {
      final width = (box.width * density).ceil(), height = (box.height * density).ceil();
      final recorder = ui.PictureRecorder();
      final own = Canvas(recorder)
        ..scale(density)
        ..translate(-box.left, -box.top);
      draw(own);
      final recorded = recorder.endRecording();
      picture = recorded.toImageSync(width, height);
      recorded.dispose();
      if (_pictures.length >= _most) _pictures.remove(_pictures.keys.first)!.dispose();
    }
    _pictures[key] = picture; // last again: the one that wasn't used for longest goes first
    canvas.drawImageRect(
      picture,
      Rect.fromLTWH(0, 0, box.width * density, box.height * density),
      box,
      Paint()
        ..filterQuality = FilterQuality.medium
        ..color = Color.fromRGBO(0, 0, 0, alpha.clamp(0, 1)),
    );
  }

  /// Forgets them all, when the app gets another look.
  static void clear() {
    for (final picture in _pictures.values) {
      picture.dispose();
    }
    _pictures.clear();
  }

  /// The pixels of one dp on this phone, for drawings that fill a part of the screen.
  static double get screen =>
      ui.PlatformDispatcher.instance.views.first.devicePixelRatio.clamp(1.0, 3.0);
}
