import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import 'festival_art.dart';
import 'ganesha_line.dart';

const _marigold = Color(0xFFFFB11F);
const _saffron = Color(0xFFF7820F);
const _shadow = Color(0xFFC4500A);
const _leaf = Color(0xFF6FA03A);
const _leafDark = Color(0xFF3F6B22);
const _cream = Color(0xFFFFF0D2);

/// Ganesh Chaturthi: a marigold toran with mango leaves over the door, and Ganesha drawn in gold.
class GaneshArt extends FestivalArt {
  const GaneshArt();

  static const _swags = 4;

  @override
  void still(Canvas canvas, ArtFrame f) {
    final u = f.u;
    final at = Offset(f.w - 94 * u, f.h - 31 * u);
    glow(canvas, at, 66 * u, _marigold, 0.3);
    placed(canvas, at, u * 0.62, () {
      around(canvas, 36, (i) {
        final far = i.isEven ? 68.0 : 63.0;
        canvas.drawLine(const Offset(0, -57), Offset(0, -far), line(_marigold, 1.6, 0.5));
      });
      canvas.drawCircle(Offset.zero, 53, line(_marigold, 1.1, 0.45));
      paintGanesha(canvas, line(_cream, 2.1, 0.9));
    });
    fadedLeft(canvas, f, left: 0.55, () => _toran(canvas, f));
  }

  @override
  void moving(Canvas canvas, ArtFrame f, double t) {
    // Loose petals fall from the garland.
    final random = Random(4);
    for (var i = 0; i < 11; i++) {
      final x = f.w * (0.42 + 0.58 * random.nextDouble());
      final start = random.nextDouble();
      final progress = (start + t) % 1;
      final alpha = sin(pi * progress) * 0.7;
      placed(
        canvas,
        Offset(
          x + sin(2 * pi * (t * 2 + start)) * 6 * f.u,
          f.top + (f.size.height - f.top) * progress,
        ),
        f.u,
        turn: 2 * pi * (t + start),
        () => canvas.drawPath(petal(6, 2.6), fill(i.isEven ? _marigold : _saffron, alpha)),
      );
    }
  }

  /// A marigold toran with mango leaves, as over a front door.
  @override
  void bandStill(Canvas canvas, Size size) => _toran(canvas, _bandFrame(size));

  static ArtFrame _bandFrame(Size size) => ArtFrame(size, top: 24, unit: 0.86);

  /// Brass bells in the bows of the toran, ringing softly.
  @override
  void bandMoving(Canvas canvas, Size size, double t) {
    final each = size.width / _swags;
    for (var i = 0; i < _swags; i++) {
      final swing = sin(2 * pi * (t * 6 + i * 0.25)) * 0.16;
      final from = Offset((i + 0.5) * each, 14);
      const box = Rect.fromLTRB(-12, -4, 12, 22);
      hanging(canvas, from, 13, swing, _shadow, 'bell', box, _bell, scale: 0.92);
    }
  }

  /// A temple bell hanging from (0, 0), 20 high.
  void _bell(Canvas canvas) {
    final body = Path()
      ..moveTo(-2.5, 1)
      ..cubicTo(-8, 3, -6.5, 11, -10, 15.5)
      ..lineTo(10, 15.5)
      ..cubicTo(6.5, 11, 8, 3, 2.5, 1)
      ..close();
    canvas
      ..drawCircle(const Offset(0, 18), 2.6, fill(const Color(0xFF9A5F10)))
      ..drawPath(
        body,
        Paint()
          ..shader = ui.Gradient.linear(
            const Offset(-9, 0),
            const Offset(9, 0),
            const [Color(0xFFC98516), Color(0xFFFFE08A), Color(0xFFE0A02A), Color(0xFFA96C0E)],
            const [0, 0.35, 0.6, 1],
          ),
      )
      ..drawLine(const Offset(-10, 15.5), const Offset(10, 15.5), line(const Color(0xFF9A5F10), 2))
      ..drawCircle(Offset.zero, 2, line(const Color(0xFFB87A14), 1.4));
  }

  @override
  void motif(Canvas canvas, int index) {
    if (index.isEven) {
      _flower(canvas, Offset.zero, 7.5, index % 4 == 0);
    } else {
      placed(canvas, const Offset(0, 8), 0.62, () => _modak(canvas));
    }
  }

  void _toran(Canvas canvas, ArtFrame f) {
    final u = f.u, width = f.w / _swags, drop = f.top * 0.4 + 6 * u;
    for (var i = 0; i < _swags; i++) {
      Offset on(double k) => Offset((i + k) * width, 4 * k * (1 - k) * drop - 1);
      for (final k in const [0.2, 0.35, 0.5, 0.65, 0.8]) {
        placed(canvas, on(k), u, turn: pi + (0.5 - k) * 0.5, () => _mangoLeaf(canvas, 19));
      }
      final count = max(6, (width / (10 * u)).round());
      for (var j = 0; j <= count; j++) {
        _flower(canvas, on(j / count), 5.8 * u, j.isEven);
      }
    }
    for (var i = 0; i <= _swags; i++) {
      final x = i * width, end = drop + 12 * u;
      placed(canvas, Offset(x, end - 5 * u), u, turn: pi, () => _mangoLeaf(canvas, 17));
      for (var y = 0.0; y < end; y += 9.5 * u) {
        _flower(canvas, Offset(x, y), 5.4 * u, (y / (9.5 * u)).round().isOdd);
      }
    }
  }

  void _mangoLeaf(Canvas canvas, double length) {
    canvas
      ..drawPath(
        petal(length, 5.4),
        Paint()
          ..shader = ui.Gradient.linear(Offset.zero, Offset(0, -length), const [_leafDark, _leaf]),
      )
      ..drawLine(Offset.zero, Offset(0, -length * 0.86), line(_cream, 0.6, 0.45));
  }

  /// A marigold: three frilled rings, each lighter towards the middle.
  void _flower(Canvas canvas, Offset at, double r, bool yellow) => placed(canvas, at, r / 10, () {
    final outer = yellow ? _marigold : _saffron;
    final inner = yellow ? const Color(0xFFFFD45C) : _marigold;
    around(canvas, 10, (_) => canvas.drawCircle(const Offset(0, -7.4), 2.9, fill(outer)));
    canvas.drawCircle(Offset.zero, 7.6, fill(yellow ? _saffron : _shadow));
    around(canvas, 8, (_) => canvas.drawCircle(const Offset(0, -4.6), 2.5, fill(outer)));
    around(canvas, 5, (_) => canvas.drawCircle(const Offset(0, -2), 1.9, fill(inner)));
  });

  /// A steamed sweet standing on (0, 0), pleated up to its tip.
  void _modak(Canvas canvas) {
    final body = Path()
      ..moveTo(-9, 0)
      ..cubicTo(-20, -4, -16, -17, -5, -22)
      ..quadraticBezierTo(-1, -25, 0, -30)
      ..quadraticBezierTo(1, -25, 5, -22)
      ..cubicTo(16, -17, 20, -4, 9, 0)
      ..close();
    final pleat = line(_saffron, 1.1, 0.75);
    canvas
      ..drawPath(
        body,
        Paint()
          ..shader = ui.Gradient.linear(const Offset(-14, -20), const Offset(14, 0), const [
            Color(0xFFFFFAEE),
            Color(0xFFF6D49A),
          ]),
      )
      ..drawPath(body, line(_saffron, 1.6));
    for (final x in const [-9.5, -4.5, 0.0, 4.5, 9.5]) {
      canvas.drawPath(
        Path()
          ..moveTo(x * 0.1, -26)
          ..quadraticBezierTo(x * 1.35, -14, x * 0.85, -1.5),
        pleat,
      );
    }
  }
}
