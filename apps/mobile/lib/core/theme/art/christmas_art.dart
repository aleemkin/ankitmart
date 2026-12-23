import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import 'festival_art.dart';

const _snow = Color(0xFFF4FAFF);
const _pine = Color(0xFF1F7A54);
const _pineDark = Color(0xFF0F5039);
const _red = Color(0xFFD9303E);
const _gold = Color(0xFFF7C948);
const _bulbs = [Color(0xFFFF5A5F), _gold, Color(0xFF5BD1A0), Color(0xFF6FB7FF)];

/// Christmas: snow falling on hills with lit fir trees, under a string of coloured lights.
class ChristmasArt extends FestivalArt {
  const ChristmasArt();

  /// How far each tree is from the right edge, how far it stands above the ground, and its size.
  static const _trees = [(98.0, 5.0, 0.62), (22.0, 5.0, 0.74), (60.0, 1.0, 1.0)];

  @override
  void still(Canvas canvas, ArtFrame f) {
    final u = f.u;
    glow(canvas, Offset(f.w - 60 * u, f.h - 30 * u), 90 * u, _gold, 0.2);
    _hill(canvas, f, 15, 0.22, 0.4);
    for (final (right, up, size) in _trees) {
      placed(canvas, Offset(f.w - right * u, f.h - up * u), size * u, () => _tree(canvas));
    }
    _hill(canvas, f, 5, 0.85, 2.1);
    canvas.drawPath(_wire(f), line(_pineDark, 1.4, 0.9));
  }

  @override
  void moving(Canvas canvas, ArtFrame f, double t) {
    final u = f.u;
    for (final metric in _wire(f).computeMetrics()) {
      final count = (metric.length / 25).floor();
      for (var i = 0; i < count; i++) {
        final at = metric.getTangentForOffset((i + 0.5) * metric.length / count)!.position;
        final color = _bulbs[i % _bulbs.length];
        final on = 0.5 + 0.5 * sin(2 * pi * (t * 6 + (i % 3) / 3));
        glow(canvas, at + const Offset(0, 5), 13, color, 0.15 + 0.5 * on);
        canvas.drawOval(
          Rect.fromCenter(center: at + const Offset(0, 5), width: 5, height: 8),
          fill(Color.lerp(color, _snow, on * 0.45)!, 0.7 + 0.3 * on),
        );
      }
    }
    // Each flake falls a whole number of times, so the loop has no seam.
    final random = Random(3);
    for (var i = 0; i < 46; i++) {
      final x = random.nextDouble() * f.w, start = random.nextDouble();
      final r = (0.8 + random.nextDouble() * 1.5) * u;
      final y = ((start + t * (1 + i % 2)) % 1) * (f.h + 10) - 5;
      canvas.drawCircle(
        Offset(x + sin(2 * pi * (t * 2 + start)) * 6 * u, y),
        r,
        fill(_snow, 0.35 + 0.4 * random.nextDouble()),
      );
    }
  }

  static Swag _garland(Size size) => Swag.fit(size.width, 98, 15, top: 9);

  /// A fir garland with red bows where it's tied.
  @override
  void bandStill(Canvas canvas, Size size) {
    final garland = _garland(size), random = Random(6);
    const greens = [_pineDark, _pine, Color(0xFF3B9A6C)];
    for (final (layer, color) in greens.indexed) {
      for (var x = -4.0; x < size.width + 4; x += 1.7) {
        final at = garland.at(x);
        for (final side in const [-1, 1]) {
          final way =
              side * (pi / 2 - 0.55 + random.nextDouble() * 0.9) + random.nextDouble() * 0.3;
          final end = at + Offset.fromDirection(way, 9 - layer * 2 + random.nextDouble() * 2.5);
          canvas.drawLine(at, end, line(color, 1.25));
        }
      }
    }
    for (var i = 0; i <= garland.count; i++) {
      placed(canvas, Offset(i * garland.each, 10), 1, () => _bow(canvas));
    }
  }

  /// Baubles, gifts and stars swinging from it, among lights that take turns.
  @override
  void bandMoving(Canvas canvas, Size size, double t) {
    final garland = _garland(size);
    for (var i = 0; i < garland.count * 3; i++) {
      final from = garland.at((i + 0.5) * garland.each / 3) + const Offset(0, 6);
      final swing = sin(2 * pi * (t * 4 + i * 0.23)) * 0.12;
      final kind = switch (i % 3) {
        1 => 'star',
        2 when i.isEven => 'gift',
        _ => 'bauble',
      };
      const box = Rect.fromLTRB(-13, -1, 13, 24);
      hanging(canvas, from, 4, swing, _gold, ('christmas', kind), box, scale: 0.86, (canvas) {
        canvas.translate(0, 11);
        final gold = star(Offset.zero, 10, points: 5, inner: 0.45);
        switch (kind) {
          case 'star':
            canvas
              ..drawPath(gold, fill(_gold))
              ..drawPath(gold, line(const Color(0xFFC98A12), 1));
          case 'gift':
            _gift(canvas);
          default:
            _bauble(canvas);
        }
      });
    }
    final lights = garland.count * 6;
    for (var i = 0; i < lights; i++) {
      if (i % 6 == 0) continue;
      final at = garland.at(i * size.width / lights) + Offset(0, i.isEven ? -2.5 : 2.5);
      final on = 0.5 + 0.5 * sin(2 * pi * (t * 7 + (i % 3) / 3)), color = _bulbs[i % 4];
      glow(canvas, at, 9, color, 0.75 * on);
      canvas.drawCircle(at, 2.3, fill(Color.lerp(color, _snow, on * 0.5)!));
    }
  }

  void _bow(Canvas canvas) {
    for (final side in const [-1.0, 1.0]) {
      final loop = Path()
        ..cubicTo(side * 5, -11, side * 16, -9, side * 14, 0)
        ..cubicTo(side * 15, 8, side * 5, 7, 0, 0)
        ..close();
      final tail = Path()
        ..lineTo(side * 9, 19)
        ..lineTo(side * 5, 17)
        ..lineTo(side * 2, 21)
        ..close();
      canvas
        ..drawPath(tail, fill(const Color(0xFFB01E2E)))
        ..drawPath(loop, fill(_red))
        ..drawPath(loop, line(const Color(0xFF8E1422), 1));
    }
    canvas.drawCircle(Offset.zero, 3.4, fill(const Color(0xFF9E1828)));
  }

  @override
  void motif(Canvas canvas, int index) {
    switch (index % 4) {
      case 0:
        placed(canvas, const Offset(0, 10), 0.36, () => _tree(canvas));
      case 1:
        _bauble(canvas);
      case 2:
        _gift(canvas);
      default:
        canvas.drawPath(star(Offset.zero, 8, points: 5, inner: 0.45), fill(_gold));
    }
  }

  Path _wire(ArtFrame f) {
    final path = Path()..moveTo(-4, f.top * 0.35);
    const swags = 4;
    final width = (f.w + 8) / swags;
    for (var i = 0; i < swags; i++) {
      path.relativeQuadraticBezierTo(width / 2, 22, width, 0);
    }
    return path;
  }

  void _hill(Canvas canvas, ArtFrame f, double height, double alpha, double phase) {
    final path = Path()..moveTo(0, f.size.height);
    for (var i = 0; i <= 24; i++) {
      final x = f.w * i / 24;
      path.lineTo(x, f.h - (height + sin(phase + x / f.w * 5) * 4) * f.u);
    }
    path
      ..lineTo(f.w, f.size.height)
      ..close();
    // Mostly on the right, so the greeting stays on the plain ground.
    canvas.drawPath(
      path,
      Paint()
        ..shader = ui.Gradient.linear(Offset(f.w * 0.35, 0), Offset(f.w * 0.8, 0), [
          _snow.withValues(alpha: alpha * 0.12),
          _snow.withValues(alpha: alpha),
        ]),
    );
  }

  /// A fir standing on (0, 0), 40 wide and 58 high, with snow on its branches.
  void _tree(Canvas canvas) {
    canvas.drawRect(const Rect.fromLTRB(-3, -8, 3, 0), fill(const Color(0xFF7A4A2B)));
    for (final (y, half, height) in const [
      (-6.0, 20.0, 22.0),
      (-19.0, 15.5, 19.0),
      (-31.0, 11.0, 18.0),
    ]) {
      final tier = Path()
        ..moveTo(0, y - height)
        ..quadraticBezierTo(half * 0.35, y - height * 0.4, half, y)
        ..quadraticBezierTo(0, y + 5, -half, y)
        ..quadraticBezierTo(-half * 0.35, y - height * 0.4, 0, y - height)
        ..close();
      canvas
        ..drawPath(
          tier,
          Paint()
            ..shader = ui.Gradient.linear(Offset(-half, 0), Offset(half, 0), const [
              _pine,
              _pineDark,
            ]),
        )
        ..drawPath(
          Path()
            ..moveTo(-half * 0.92, y + 0.3)
            ..quadraticBezierTo(0, y + 4.6, half * 0.92, y + 0.3),
          line(_snow, 2, 0.85),
        );
    }
    for (final (i, (x, y)) in const [
      (-9.0, -10.0),
      (6.0, -12.0),
      (-3.0, -22.0),
      (7.0, -25.0),
      (-1.0, -35.0),
    ].indexed) {
      canvas.drawCircle(Offset(x, y), 2, fill(_bulbs[i % 3 == 2 ? 3 : i % 3]));
    }
    glow(canvas, const Offset(0, -51), 12, _gold, 0.6);
    canvas.drawPath(star(const Offset(0, -51), 6, points: 5, inner: 0.45), fill(_gold));
  }

  void _bauble(Canvas canvas) {
    const at = Offset(0, 1.5);
    canvas
      ..drawCircle(
        at,
        7.5,
        Paint()
          ..shader = ui.Gradient.radial(
            at - const Offset(2.5, 3),
            11,
            const [Color(0xFFFF8A8F), _red, Color(0xFF9A1526)],
            const [0, 0.45, 1],
          ),
      )
      ..drawRect(const Rect.fromLTRB(-2, -8, 2, -5), fill(_gold))
      ..drawCircle(const Offset(0, -9), 1.4, line(_gold, 1))
      ..drawLine(const Offset(-7, 2.5), const Offset(7, 2.5), line(_gold, 1.4));
  }

  void _gift(Canvas canvas) {
    final ribbon = line(_gold, 2.2);
    canvas
      ..drawRRect(RRect.fromLTRBR(-8, -2, 8, 9, const Radius.circular(1.5)), fill(_red))
      ..drawRRect(
        RRect.fromLTRBR(-9, -5, 9, -1, const Radius.circular(1.5)),
        fill(const Color(0xFFB81F2F)),
      )
      ..drawLine(const Offset(0, -4), const Offset(0, 8.5), ribbon)
      ..drawOval(const Rect.fromLTRB(-6.5, -9.5, -0.5, -5), line(_gold, 1.6))
      ..drawOval(const Rect.fromLTRB(0.5, -9.5, 6.5, -5), line(_gold, 1.6));
  }
}
