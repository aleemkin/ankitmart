import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import 'festival_art.dart';
import 'sprites.dart';

const _flame = Color(0xFFFFB02E);
const _core = Color(0xFFFFF6CF);
const _gold = Color(0xFFFFC34D);
const _clay = Color(0xFFB4481F);
const _pink = Color(0xFFF0508A);
const _teal = Color(0xFF3FBFB0);
const _orange = Color(0xFFFF8A3D);

/// Diwali: a row of lit diyas in front of a rangoli, with sparks rising into the night.
class DiwaliArt extends FestivalArt {
  const DiwaliArt();

  /// How far each diya is from the right edge, and its size.
  static const _diyas = [(52.0, 1.1), (108.0, 0.76), (151.0, 0.64), (190.0, 0.55)];

  @override
  void still(Canvas canvas, ArtFrame f) {
    final u = f.u;
    placed(canvas, Offset(f.w - 52 * u, f.h), u * 0.8, () => _rangoli(canvas));
    for (final (i, (right, size)) in _diyas.indexed) {
      final at = _diyaAt(f, right);
      canvas.saveLayer(null, fill(_clay, 1 - i * 0.12));
      placed(canvas, at, size * u, () => _bowl(canvas));
      canvas.restore();
    }
  }

  @override
  void moving(Canvas canvas, ArtFrame f, double t) {
    final u = f.u;
    for (final (i, (right, size)) in _diyas.indexed) {
      final at = _diyaAt(f, right) + Offset(0, -13 * size * u);
      // Two rhythms that both end where they began, so no two flames look alike.
      final flicker =
          0.6 * sin(2 * pi * (t * 5 + i * 0.37)) + 0.4 * sin(2 * pi * (t * 9 + i * 0.61));
      glow(canvas, at + Offset(0, -10 * size * u), (50 + 4 * flicker) * size * u, _flame, 0.42);
      _flicker(canvas, at, size * u, flicker);
    }
    final random = Random(7);
    for (var i = 0; i < 22; i++) {
      final x = f.w - (10 + 230 * pow(random.nextDouble(), 1.3)) * u;
      final start = random.nextDouble();
      final r = (0.7 + random.nextDouble() * 1.3) * u;
      final progress = (start + t) % 1;
      final at = Offset(x + sin(2 * pi * (t + start)) * 5 * u, (f.h - 20 * u) * (1 - progress));
      final alpha = sin(pi * progress) * 0.8;
      glow(canvas, at, r * 4, _gold, alpha * 0.5);
      canvas.drawCircle(at, r, fill(_core, alpha));
    }
  }

  static double _step(Size size) => size.width / max(4, (size.width / 78).round());

  /// Half rangolis along a border, with a clay lamp between each two.
  @override
  void bandStill(Canvas canvas, Size size) {
    final step = _step(size), floor = size.height - 7;
    canvas
      ..save()
      ..clipRect(Rect.fromLTRB(0, 0, size.width, floor));
    for (var i = 0; i * step <= size.width; i++) {
      final color = i.isEven ? const Color(0xFFD93A78) : const Color(0xFF6B2C91);
      placed(canvas, Offset(i * step, floor), 1, () {
        around(canvas, 14, (k) {
          canvas
            ..drawPath(petal(27, 5.5), fill(k.isEven ? color : _orange))
            ..drawCircle(const Offset(0, -30), 1.5, fill(_gold));
        });
        around(canvas, 14, turn: pi / 14, (_) => canvas.drawPath(petal(18, 4), fill(_gold)));
        canvas
          ..drawCircle(Offset.zero, 9, fill(color))
          ..drawCircle(Offset.zero, 6, fill(_core))
          ..drawCircle(Offset.zero, 3.4, fill(_teal));
      });
    }
    canvas
      ..restore()
      ..drawLine(Offset(0, floor + 0.8), Offset(size.width, floor + 0.8), line(_clay, 1.6));
    for (var x = 4.0; x < size.width; x += 9) {
      canvas.drawCircle(Offset(x, floor + 5), 1.3, fill(_orange));
    }
    for (var i = 0; i * step < size.width; i++) {
      placed(canvas, Offset((i + 0.5) * step, floor), 0.74, () => _bowl(canvas));
    }
  }

  @override
  void bandMoving(Canvas canvas, Size size, double t) {
    final step = _step(size), floor = size.height - 7;
    for (var i = 0; i * step < size.width; i++) {
      final at = Offset((i + 0.5) * step, floor - 9.6);
      final flicker =
          0.6 * sin(2 * pi * (t * 6 + i * 0.37)) + 0.4 * sin(2 * pi * (t * 11 + i * 0.61));
      glow(canvas, at + const Offset(0, -9), 25 + 2 * flicker, _flame, 0.42);
      _flicker(canvas, at, 0.78, flicker);
    }
  }

  @override
  void motif(Canvas canvas, int index) {
    if (index.isEven) {
      placed(canvas, const Offset(0, 9), 0.52, () {
        _bowl(canvas);
        placed(canvas, const Offset(0, -13), 1, () => _fire(canvas, 0));
      });
    } else {
      around(canvas, 8, (i) => canvas.drawPath(petal(8.5, 2.6), fill(i.isEven ? _pink : _orange)));
      canvas.drawCircle(Offset.zero, 2.2, fill(_gold));
    }
  }

  Offset _diyaAt(ArtFrame f, double right) => Offset(f.w - right * f.u, f.h - 1 * f.u);

  /// A clay lamp standing on (0, 0), 44 wide, its rim 13 above.
  void _bowl(Canvas canvas) {
    final bowl = Path()
      ..moveTo(-22, -15)
      ..cubicTo(-18, -2, -9, 0, 0, 0)
      ..cubicTo(9, 0, 18, -2, 22, -15)
      ..quadraticBezierTo(0, -8, -22, -15)
      ..close();
    final rim = Path()
      ..moveTo(-22, -15)
      ..quadraticBezierTo(0, -20, 22, -15)
      ..quadraticBezierTo(0, -7, -22, -15)
      ..close();
    canvas
      ..drawPath(
        bowl,
        Paint()
          ..shader = ui.Gradient.linear(
            const Offset(0, -15),
            Offset.zero,
            const [Color(0xFFE77A3A), _clay, Color(0xFF6E2412)],
            const [0, 0.5, 1],
          ),
      )
      ..drawPath(rim, fill(const Color(0xFF7A2A12)))
      ..drawPath(rim, line(_gold, 1));
    for (final (x, y) in const [
      (-13.0, -7.4),
      (-6.8, -5.4),
      (0.0, -4.8),
      (6.8, -5.4),
      (13.0, -7.4),
    ]) {
      canvas.drawCircle(Offset(x, y), 1.4, fill(_gold));
    }
  }

  /// The kept flame, leaning and stretching a little with [flicker] (−1 to 1).
  void _flicker(Canvas canvas, Offset at, double size, double flicker) =>
      placed(canvas, at, size, turn: flicker * 0.07, () {
        canvas.scale(1, 1 + 0.07 * flicker);
        const box = Rect.fromLTRB(-10, -28, 10, 2);
        Sprites.draw(canvas, 'flame', box, (canvas) => _fire(canvas, 0), density: 4);
      });

  /// The flame on (0, 0), leaning a little with [flicker] (−1 to 1).
  void _fire(Canvas canvas, double flicker) {
    Path tongue(double height, double width) => Path()
      ..moveTo(0, 0)
      ..cubicTo(-width, -height * 0.2, -width * 0.7, -height * 0.55, flicker * 1.6, -height)
      ..cubicTo(width * 0.7, -height * 0.55, width, -height * 0.2, 0, 0)
      ..close();
    final height = 25 + 1.8 * flicker;
    canvas
      ..drawPath(
        tongue(height, 9.5),
        Paint()
          ..shader = ui.Gradient.linear(
            Offset(0, -height),
            Offset.zero,
            const [Color(0xFFFFE07A), _flame, Color(0xFFF0641E)],
            const [0, 0.55, 1],
          ),
      )
      ..drawPath(tongue(height * 0.6, 5), fill(_core));
  }

  /// Centred on the ground line, so its upper half shows above what covers the rest.
  void _rangoli(Canvas canvas) {
    glow(canvas, Offset.zero, 120, _gold, 0.16);
    canvas.saveLayer(null, fill(_gold, 0.62));
    around(canvas, 24, (i) {
      canvas
        ..save()
        ..translate(0, -72)
        ..drawPath(petal(16, 6.5), fill(i.isEven ? _gold : _teal))
        ..restore()
        ..drawCircle(const Offset(0, -94), 1.5, fill(_core));
    });
    canvas.drawCircle(Offset.zero, 71, line(_core, 1.4));
    around(canvas, 12, (_) {
      canvas
        ..save()
        ..translate(0, -38)
        ..drawPath(petal(31, 11), fill(_pink))
        ..drawPath(petal(21, 6), fill(_orange))
        ..restore();
    });
    around(
      canvas,
      12,
      turn: pi / 12,
      (_) => canvas.drawCircle(const Offset(0, -62), 2.4, fill(_gold)),
    );
    canvas
      ..drawCircle(Offset.zero, 38, fill(const Color(0xFF8A2461)))
      ..drawCircle(Offset.zero, 38, line(_core, 1.4))
      ..restore();
  }
}
