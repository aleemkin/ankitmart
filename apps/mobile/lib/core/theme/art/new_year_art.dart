import 'dart:math';

import 'package:flutter/painting.dart';

import 'festival_art.dart';

const _champagne = Color(0xFFFFE3A1);
const _gold = Color(0xFFF0C255);
const _pink = Color(0xFFFF7FB0);
const _blue = Color(0xFF7CC4FF);
const _mint = Color(0xFF7FF0CF);

/// New Year: fireworks over a city at midnight.
class NewYearArt extends FestivalArt {
  const NewYearArt();

  /// Each firework: from the right edge, above the ground, its size, its colours, and its turn.
  static const _bursts = [
    (52.0, 44.0, 27.0, _gold, _pink, 0.30),
    (112.0, 56.0, 19.0, _blue, _mint, 0.62),
    (20.0, 72.0, 16.0, _pink, _champagne, 0.95),
  ];

  @override
  void still(Canvas canvas, ArtFrame f) {
    final u = f.u;
    fadedLeft(canvas, f, left: 0.12, until: 0.6, () {
      glow(canvas, Offset(f.w - 60 * u, f.h), 130 * u, _gold, 0.16);
      final random = Random(5);
      for (var x = 0.0; x < f.w;) {
        final width = (9 + random.nextDouble() * 11) * u;
        final height = (9 + random.nextDouble() * 17) * u;
        final tower = Rect.fromLTRB(x, f.h - height, x + width + 0.5, f.size.height);
        canvas.drawRect(tower, fill(const Color(0xFF050A20), 0.72));
        for (var y = tower.top + 3 * u; y < f.h - 2; y += 4.2 * u) {
          for (var wx = x + 2.4 * u; wx < x + width - 3 * u; wx += 3.8 * u) {
            if (random.nextDouble() < 0.5) {
              canvas.drawRect(Rect.fromLTWH(wx, y, 1.5 * u, 1.9 * u), fill(_champagne, 0.75));
            }
          }
        }
        x += width;
      }
    });
  }

  @override
  void moving(Canvas canvas, ArtFrame f, double t) {
    final u = f.u;
    for (final (right, up, size, color, tip, turn) in _bursts) {
      // Three times a round: it opens fast, hangs, and fades.
      final p = (t * 3 + turn) % 1;
      final open = 1 - pow(1 - min(1, p / 0.45), 3).toDouble();
      final alpha = p < 0.5 ? 1.0 : 1 - (p - 0.5) / 0.5;
      final at = Offset(f.w - right * u, f.h - up * u + p * p * 7 * u);
      glow(canvas, at, size * 1.9 * open * u, color, 0.35 * alpha);
      _burst(canvas, at, size * open * u, color, tip, alpha, drop: p * 3.5 * u);
    }
    final random = Random(9);
    for (var i = 0; i < 18; i++) {
      final at = Offset(
        f.w * (0.3 + random.nextDouble() * 0.7),
        f.top + random.nextDouble() * (f.h - f.top) * 0.75,
      );
      final shine = 0.5 + 0.5 * sin(2 * pi * (t * 4 + random.nextDouble()));
      canvas.drawPath(star(at, 2.4 * u, inner: 0.25), fill(_champagne, 0.2 + 0.55 * shine));
    }
  }

  @override
  void motif(Canvas canvas, int index) {
    switch (index % 3) {
      case 0:
        _burst(canvas, Offset.zero, 10, const Color(0xFFE0A526), const Color(0xFFE8588F), 1);
      case 1:
        _balloon(canvas);
      default:
        canvas.drawPath(
          star(Offset.zero, 8, points: 5, inner: 0.45),
          fill(const Color(0xFFE9B63B)),
        );
    }
  }

  void _burst(
    Canvas canvas,
    Offset at,
    double r,
    Color color,
    Color tip,
    double alpha, {
    double drop = 0,
  }) {
    if (r <= 0.5) return;
    const rays = 14;
    for (var i = 0; i < rays; i++) {
      final long = i.isEven;
      final end =
          at + Offset.fromDirection(2 * pi * i / rays, long ? r : r * 0.68) + Offset(0, drop);
      final start = at + Offset.fromDirection(2 * pi * i / rays, r * 0.28);
      canvas
        ..drawLine(start, end, line(long ? color : tip, max(0.9, r * 0.055), alpha * 0.9))
        ..drawCircle(end, max(0.9, r * 0.085), fill(long ? tip : color, alpha));
    }
  }

  void _balloon(Canvas canvas) {
    const blue = Color(0xFF3F7FE0);
    canvas
      ..drawPath(
        Path()
          ..moveTo(0, 5)
          ..quadraticBezierTo(-3, 7.5, 0, 10),
        line(blue, 1),
      )
      ..drawOval(const Rect.fromLTRB(-6, -10, 6, 4), fill(blue))
      ..drawPath(
        Path()..addPolygon(const [Offset(0, 3), Offset(-2, 6), Offset(2, 6)], true),
        fill(blue),
      )
      ..drawOval(const Rect.fromLTRB(-3.6, -7.5, -1, -3), fill(const Color(0xFFFFFFFF), 0.55));
  }
}
