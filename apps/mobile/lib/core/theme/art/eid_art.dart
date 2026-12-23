import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import 'festival_art.dart';
import 'sprites.dart';

const _gold = Color(0xFFE5C46F);
const _ivory = Color(0xFFFFF6DC);
const _amber = Color(0xFFFFB84A);
const _brass = Color(0xFFB98B35);

/// Eid: a crescent night over a row of mosque arches, with fanous lanterns.
class EidArt extends FestivalArt {
  const EidArt();

  static const _stars = [
    (0.47, 0.20, 2.6),
    (0.56, 0.52, 2.0),
    (0.66, 0.70, 2.8),
    (0.80, 0.80, 2.0),
    (0.97, 0.66, 3.0),
    (0.985, 0.10, 2.2),
    (0.36, 0.42, 1.6),
    (0.72, 0.08, 1.8),
  ];

  @override
  void still(Canvas canvas, ArtFrame f) {
    final u = f.u;
    _arches(canvas, f);
    final moon = Offset(f.w - 36 * u, f.h - 30 * u);
    glow(canvas, moon, 64 * u, _gold, 0.32);
    canvas.drawPath(_crescent(moon, 21 * u), _goldLeaf(moon, 21 * u));
  }

  @override
  void moving(Canvas canvas, ArtFrame f, double t) {
    final u = f.u;
    for (final (i, (x, y, r)) in _stars.indexed) {
      final shine = 0.55 + 0.35 * sin(2 * pi * (t * 2 + i / 5));
      final at = Offset(f.w * x, f.top + (f.h - f.top) * y);
      canvas.drawPath(star(at, r * 1.6 * u, inner: 0.28), fill(_ivory, shine));
    }
    _hanging(canvas, Offset(f.w - 86 * u, 0), f.h - 57 * u, u, sin(2 * pi * t) * 0.035);
    _hanging(
      canvas,
      Offset(f.w - 130 * u, 0),
      f.h - 66 * u,
      u * 0.76,
      sin(2 * pi * t + 1.4) * 0.045,
    );
  }

  static Swag _string(Size size) => Swag.fit(size.width, 98, 9);

  @override
  void bandStill(Canvas canvas, Size size) =>
      canvas.drawPath(_string(size).path, line(_brass, 1.2));

  /// Lanterns, crescents and stars hanging from a golden string.
  @override
  void bandMoving(Canvas canvas, Size size, double t) {
    final string = _string(size);
    for (var i = 0; i < string.count * 4; i++) {
      final from = string.at((i + 0.5) * string.each / 4);
      final swing = sin(2 * pi * (t * 3 + i * 0.21)) * 0.07;
      switch (i % 4) {
        case 0 || 2:
          final twinkle = 0.7 + 0.3 * sin(2 * pi * (t * 5 + i / 7));
          const box = Rect.fromLTRB(-8, -2, 8, 13);
          hanging(canvas, from, i % 8 == 2 ? 17 : 10, swing, _brass, 'eid star', box, (canvas) {
            canvas.drawPath(star(const Offset(0, 5), 5.5, points: 5, inner: 0.45), fill(_brass));
          }, alpha: twinkle);
        case 1:
          placed(canvas, from, 0.78, turn: swing, () {
            canvas.drawLine(Offset.zero, const Offset(0, 4), line(_brass, 1.2));
            glow(canvas, const Offset(0, 33), 26, _amber, 0.5);
            canvas.translate(0, 4);
            _lantern(canvas);
          });
        default:
          const box = Rect.fromLTRB(-13, -2, 13, 23);
          hanging(canvas, from, 12, swing, _brass, 'eid moon', box, (canvas) {
            canvas.drawPath(_crescent(const Offset(0, 10), 10), _goldLeafDark);
          });
      }
    }
  }

  /// Darker than the header's moon, to stand out on a light page.
  static final _goldLeafDark = Paint()
    ..shader = ui.Gradient.linear(const Offset(-8, 0), const Offset(8, 20), const [
      Color(0xFFE0B64E),
      Color(0xFF9A6F1E),
    ]);

  @override
  void motif(Canvas canvas, int index) {
    const gold = Color(0xFFDDA83A);
    if (index.isEven) {
      final moon = _crescent(Offset.zero, 9);
      canvas
        ..drawPath(moon, fill(gold))
        ..drawPath(star(const Offset(4.6, -1.6), 4, points: 5, inner: 0.45), fill(gold));
    } else {
      canvas.drawPath(star(Offset.zero, 6.5, points: 5, inner: 0.45), fill(gold));
    }
  }

  void _hanging(Canvas canvas, Offset from, double cord, double u, double sway) {
    placed(canvas, from, 1, turn: sway, () {
      canvas.drawLine(Offset.zero, Offset(0, cord), line(_gold, 1.1 * u, 0.75));
      glow(canvas, Offset(0, cord + 27 * u), 40 * u, _amber, 0.42);
      placed(canvas, Offset(0, cord), u, () => _lantern(canvas));
    });
  }

  void _lantern(Canvas canvas) => Sprites.draw(canvas, 'lantern', _lanternBox, _fanous);
  static const _lanternBox = Rect.fromLTRB(-14, -3, 14, 56);

  /// A lantern hanging from (0, 0), 22 wide and 52 high.
  void _fanous(Canvas canvas) {
    const top = 15.0, waist = 28.0, bottom = 42.0;
    final glass = Path()
      ..moveTo(-7, top)
      ..lineTo(-11, waist)
      ..lineTo(-6.5, bottom)
      ..lineTo(6.5, bottom)
      ..lineTo(11, waist)
      ..lineTo(7, top)
      ..close();
    final dome = Path()
      ..moveTo(-8.5, top)
      ..cubicTo(-8.5, 9, -2.5, 8.5, 0, 3.5)
      ..cubicTo(2.5, 8.5, 8.5, 9, 8.5, top)
      ..close();
    final foot = Path()
      ..moveTo(-6.5, bottom)
      ..lineTo(-9, bottom + 5)
      ..lineTo(9, bottom + 5)
      ..lineTo(6.5, bottom)
      ..close();
    final metal = Paint()
      ..shader = ui.Gradient.linear(
        const Offset(-9, 0),
        const Offset(9, 0),
        const [_brass, _ivory, _gold, _brass],
        const [0, 0.35, 0.55, 1],
      );
    final frame = line(_gold, 1.1);
    canvas
      ..drawPath(
        glass,
        Paint()
          ..shader = ui.Gradient.radial(
            const Offset(0, 31),
            17,
            const [Color(0xFFFFF3C4), _amber, Color(0xFFB5541C)],
            const [0, 0.5, 1],
          ),
      )
      ..drawPath(glass, frame)
      ..drawLine(const Offset(-2.8, top), const Offset(-4, waist), frame)
      ..drawLine(const Offset(-4, waist), const Offset(-2.6, bottom), frame)
      ..drawLine(const Offset(2.8, top), const Offset(4, waist), frame)
      ..drawLine(const Offset(4, waist), const Offset(2.6, bottom), frame)
      ..drawLine(const Offset(-11, waist), const Offset(11, waist), frame)
      ..drawPath(dome, metal)
      ..drawPath(foot, metal)
      ..drawCircle(const Offset(0, 1.6), 2.4, line(_gold, 1.2))
      ..drawLine(const Offset(0, bottom + 5), const Offset(0, bottom + 9), frame)
      ..drawCircle(const Offset(0, bottom + 10), 1.5, fill(_gold));
  }

  /// Pointed arches along the bottom, one inside the other, like a mosque's arcade.
  void _arches(Canvas canvas, ArtFrame f) {
    final u = f.u;
    final width = 48 * u, count = (f.w / width).ceil();
    final start = (f.w - count * width) / 2;
    for (var i = 0; i < count; i++) {
      final x = start + (i + 0.5) * width;
      canvas
        ..drawPath(_arch(x, f.h, width * 0.46, 52 * u), fill(_gold, 0.055))
        ..drawPath(_arch(x, f.h, width * 0.46, 52 * u), line(_gold, 1 * u, 0.22))
        ..drawPath(_arch(x, f.h, width * 0.34, 41 * u), fill(_ivory, 0.045))
        ..drawPath(_arch(x, f.h, width * 0.34, 41 * u), line(_gold, 0.7 * u, 0.13));
    }
  }

  Path _arch(double x, double floor, double half, double height) => Path()
    ..moveTo(x - half, floor + 100)
    ..lineTo(x - half, floor - height * 0.45)
    ..cubicTo(
      x - half,
      floor - height * 0.78,
      x - half * 0.3,
      floor - height * 0.8,
      x,
      floor - height,
    )
    ..cubicTo(
      x + half * 0.3,
      floor - height * 0.8,
      x + half,
      floor - height * 0.78,
      x + half,
      floor - height * 0.45,
    )
    ..lineTo(x + half, floor + 100);

  Path _crescent(Offset at, double r) => Path.combine(
    PathOperation.difference,
    Path()..addOval(Rect.fromCircle(center: at, radius: r)),
    Path()..addOval(Rect.fromCircle(center: at + Offset(r * 0.42, -r * 0.2), radius: r * 0.82)),
  );

  Paint _goldLeaf(Offset at, double r) => Paint()
    ..shader = ui.Gradient.linear(
      at + Offset(-r, -r),
      at + Offset(r, r),
      const [_ivory, _gold, _brass],
      const [0, 0.55, 1],
    );
}
