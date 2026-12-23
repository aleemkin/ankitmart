import 'dart:math';

import 'package:flutter/material.dart';

import 'festival_art.dart';
import 'sprites.dart';

const _turquoise = Color(0xFF2FD0CB);
const _yellow = Color(0xFFFFD23F);
const _violet = Color(0xFF9B5CFF);
const _pink = Color(0xFFFF6FB0);
const _orange = Color(0xFFFF8A3D);

/// Holi: thrown gulal, in splashes with loose powder around them.
class HoliArt extends FestivalArt {
  const HoliArt();

  @override
  void still(Canvas canvas, ArtFrame f) {
    final u = f.u;
    fadedLeft(canvas, f, left: 0.3, () {
      _powder(canvas, Offset(f.w * 0.05, f.h + 40 * u), 50 * u, _violet, 5);
      _powder(canvas, Offset(f.w * 0.56, 0), 34 * u, _yellow, 2);
      _powder(canvas, Offset(f.w, f.top * 0.4), 40 * u, _violet, 4);
      _powder(canvas, Offset(f.w - 160 * u, f.h + 4 * u), 28 * u, _orange, 6);
      _powder(canvas, Offset(f.w - 106 * u, f.h - 8 * u), 34 * u, _pink, 3);
      _powder(canvas, Offset(f.w - 34 * u, f.h - 24 * u), 40 * u, _turquoise, 8);
    });
  }

  @override
  void moving(Canvas canvas, ArtFrame f, double t) {
    final random = Random(11);
    const colors = [_turquoise, _yellow, _pink, _violet, _orange];
    for (var i = 0; i < 26; i++) {
      final x = f.w * (0.35 + 0.65 * random.nextDouble());
      final start = random.nextDouble();
      final size = (0.8 + random.nextDouble() * 1.8) * f.u;
      // Each speck rises once through the header, fading in and out at the ends.
      final progress = (start + t) % 1;
      final y = f.size.height * (1 - progress);
      final sway = sin(2 * pi * (t + start)) * 7 * f.u;
      final alpha = sin(pi * progress) * 0.75;
      canvas.drawCircle(Offset(x + sway, y), size, fill(colors[i % colors.length], alpha));
    }
  }

  static const _heaps = [
    Color(0xFFE0307C),
    Color(0xFFFFB800),
    Color(0xFF16B8B3),
    Color(0xFF8B4DF0),
  ];

  static double _step(Size size) => size.width / max(4, (size.width / 78).round());

  /// Brass plates heaped with gulal, on a dusting of powder.
  @override
  void bandStill(Canvas canvas, Size size) {
    final step = _step(size), floor = size.height - 6;
    final random = Random(2);
    for (var i = 0; i < size.width ~/ 2.2; i++) {
      canvas.drawCircle(
        Offset(random.nextDouble() * size.width, floor + 1 + random.nextDouble() * 5),
        0.6 + random.nextDouble() * 1.1,
        fill(_heaps[random.nextInt(4)], 0.6),
      );
    }
    for (var i = 0; i * step < size.width; i++) {
      final at = Offset((i + 0.5) * step, floor), color = _heaps[i % 4];
      final heap = Path()
        ..moveTo(at.dx - 19, at.dy - 8)
        ..cubicTo(at.dx - 12, at.dy - 13, at.dx - 7, at.dy - 27, at.dx, at.dy - 28)
        ..cubicTo(at.dx + 7, at.dy - 27, at.dx + 12, at.dy - 13, at.dx + 19, at.dy - 8)
        ..close();
      canvas
        ..drawPath(heap, fill(color))
        ..save()
        ..clipPath(heap);
      for (var k = 0; k < 60; k++) {
        canvas.drawCircle(
          at + Offset(random.nextDouble() * 38 - 19, -8 - random.nextDouble() * 20),
          0.5 + random.nextDouble() * 0.9,
          fill(k.isEven ? const Color(0xFFFFFFFF) : const Color(0xFF3A0030), k.isEven ? 0.4 : 0.14),
        );
      }
      canvas.restore();
      final plate = Path()
        ..moveTo(at.dx - 24, at.dy - 10)
        ..quadraticBezierTo(at.dx, at.dy - 5, at.dx + 24, at.dy - 10)
        ..quadraticBezierTo(at.dx + 17, at.dy, at.dx + 9, at.dy)
        ..lineTo(at.dx - 9, at.dy)
        ..quadraticBezierTo(at.dx - 17, at.dy, at.dx - 24, at.dy - 10)
        ..close();
      canvas
        ..drawPath(plate, fill(const Color(0xFFE2A63A)))
        ..drawPath(plate, line(const Color(0xFFAF7414), 1));
    }
  }

  /// Puffs of colour thrown up between the plates, one after the other.
  @override
  void bandMoving(Canvas canvas, Size size, double t) {
    final step = _step(size);
    for (var i = 0; i * step <= size.width; i++) {
      final p = (t * 3 + i * 0.37) % 1;
      final at = Offset(i * step, size.height - 16 - 20 * sin(pi / 2 * p));
      final color = _heaps[(i + 2) % 4], alpha = sin(pi * p);
      final random = Random(i % 4 + 3);
      placed(canvas, at, (5 + 7 * p) / 12, () {
        const box = Rect.fromLTRB(-18, -18, 18, 18);
        Sprites.draw(canvas, ('holi puff', i % 4), box, alpha: alpha, (canvas) {
          canvas
            ..drawPath(_splash(Offset.zero, 12, random), fill(color, 0.75))
            ..drawPath(_splash(Offset.zero, 6, random), fill(const Color(0xFFFFFFFF), 0.35));
        });
      });
      for (var k = 0; k < 9; k++) {
        final far = Offset.fromDirection(
          k * 2 * pi / 9 + i,
          (10 + random.nextDouble() * 9) * p + 4,
        );
        canvas.drawCircle(at + far, 0.8 + random.nextDouble() * 1.3, fill(color, alpha));
      }
    }
  }

  @override
  void motif(Canvas canvas, int index) {
    const colors = [_turquoise, Color(0xFFE0307C), _yellow, _violet, _orange];
    final random = Random(index + 3);
    final color = colors[index % colors.length];
    canvas.drawPath(_splash(Offset.zero, 6.5, random), fill(color));
    for (var i = 0; i < 6; i++) {
      final far = Offset.fromDirection(i * pi / 3 + index, 9 + random.nextDouble() * 3);
      canvas.drawCircle(far, 0.7 + random.nextDouble() * 0.9, fill(color, 0.8));
    }
  }

  /// A thrown handful: a haze, streaks flying out of a dense middle, and loose specks around it.
  void _powder(Canvas canvas, Offset at, double r, Color color, int seed) {
    final random = Random(seed);
    glow(canvas, at, r * 1.6, color, 0.4);
    final streaks = Path();
    for (var i = 0; i < 90; i++) {
      final angle = 2 * pi * (i + random.nextDouble()) / 90;
      final length = r * (0.62 + 0.75 * pow(random.nextDouble(), 2.4));
      final width = r * (0.03 + 0.06 * random.nextDouble());
      streaks.addPath(petal(length, width).transform(Matrix4.rotationZ(angle).storage), at);
    }
    final edge = MaskFilter.blur(BlurStyle.normal, r * 0.03);
    canvas
      ..drawPath(streaks, fill(color, 0.42)..maskFilter = edge)
      ..drawPath(_splash(at, r * 0.6, random), fill(color, 0.6)..maskFilter = edge)
      ..drawPath(
        _splash(at + Offset(-r * 0.08, -r * 0.1), r * 0.34, random),
        fill(Color.lerp(color, const Color(0xFFFFFFFF), 0.45)!, 0.4)
          ..maskFilter = MaskFilter.blur(BlurStyle.normal, r * 0.12),
      );
    for (var i = 0; i < 150; i++) {
      final distance = r * (0.55 + 1.15 * pow(random.nextDouble(), 1.5));
      final speck = at + Offset.fromDirection(random.nextDouble() * 2 * pi, distance);
      final size = r * (0.006 + 0.026 * pow(random.nextDouble(), 2));
      canvas.drawCircle(speck, size, fill(color, 0.45 + 0.5 * random.nextDouble()));
    }
  }

  /// A round shape with uneven fingers, as powder lands.
  Path _splash(Offset at, double r, Random random) {
    const count = 26;
    final points = [
      for (var i = 0; i < count; i++)
        at +
            Offset.fromDirection(
              2 * pi * i / count,
              r *
                  (i.isEven
                      ? 0.95 + random.nextDouble() * 0.45
                      : 0.68 + random.nextDouble() * 0.16),
            ),
    ];
    Offset middle(int i) => (points[i % count] + points[(i + 1) % count]) / 2;
    final path = Path()..moveTo(middle(0).dx, middle(0).dy);
    for (var i = 1; i <= count; i++) {
      final p = points[i % count], m = middle(i);
      path.quadraticBezierTo(p.dx, p.dy, m.dx, m.dy);
    }
    return path..close();
  }
}
