import 'dart:math';

import 'package:flutter/painting.dart';

import 'festival_art.dart';
import 'sprites.dart';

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
      placed(canvas, at + Offset(0, p * 2 * u), size * open * u / 27, () {
        const box = Rect.fromLTRB(-30, -30, 30, 30);
        Sprites.draw(canvas, ('burst', color), box, alpha: alpha, (canvas) {
          _burst(canvas, Offset.zero, 27, color, tip);
        });
      });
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

  static const _foil = [Color(0xFFE0A526), Color(0xFF2F62C9), Color(0xFFE8588F), Color(0xFF17A79A)];

  static Swag _string(Size size) => Swag.fit(size.width, 130, 7);

  /// Paper confetti on the ground of the party.
  @override
  void bandStill(Canvas canvas, Size size) {
    final random = Random(8);
    canvas.drawPath(_string(size).path, line(_foil[0], 1.4));
    for (var i = 0; i < size.width ~/ 7; i++) {
      placed(
        canvas,
        Offset(random.nextDouble() * size.width, 18 + random.nextDouble() * (size.height - 20)),
        1,
        turn: random.nextDouble() * pi,
        () => canvas.drawRect(
          const Rect.fromLTRB(-2, -1, 2, 1),
          fill(_foil[random.nextInt(4)], 0.55),
        ),
      );
    }
  }

  /// Foil stars and discs turning on their threads, and balloons that bob between them.
  @override
  void bandMoving(Canvas canvas, Size size, double t) {
    final string = _string(size);
    const cords = [8.0, 20.0, 12.0, 24.0, 6.0, 17.0];
    final count = string.count * 6;
    for (var i = 0; i < count; i++) {
      final from = string.at((i + 0.5) * size.width / count);
      final swing = sin(2 * pi * (t * 3 + i * 0.19)) * 0.08;
      final color = _foil[i % 4];
      if (i % 6 == 2) {
        final bob = 2.5 * sin(2 * pi * (t * 3 + i / 5));
        placed(canvas, Offset(from.dx, 33 + bob), 1.7, turn: swing * 1.5, () {
          final foil = (i ~/ 6 + 1) % 4;
          const box = Rect.fromLTRB(-8, -12, 8, 12);
          Sprites.draw(canvas, ('balloon', foil), box, density: 5, (canvas) {
            _balloon(canvas, _foil[foil]);
          });
        });
        continue;
      }
      placed(canvas, from, 1, turn: swing, () {
        final cord = cords[i % 6];
        canvas
          ..drawLine(Offset.zero, Offset(0, cord), line(const Color(0xFFCFA75A), 1))
          ..translate(0, cord + 8)
          // Turning on the thread: seen from the side it gets narrow.
          ..scale(max(0.12, cos(2 * pi * (t * 4 + i * 0.17)).abs()), 1);
        const box = Rect.fromLTRB(-10, -10, 10, 10);
        Sprites.draw(canvas, ('foil', i % 4, i.isEven), box, (canvas) {
          if (i.isEven) {
            canvas.drawPath(star(Offset.zero, 9, points: 5, inner: 0.46), fill(color));
          } else {
            canvas
              ..drawCircle(Offset.zero, 6, fill(color))
              ..drawCircle(Offset.zero, 3.4, line(const Color(0xFFFFFFFF), 1, 0.6));
          }
        });
      });
    }
  }

  @override
  void motif(Canvas canvas, int index) {
    switch (index % 3) {
      case 0:
        _burst(canvas, Offset.zero, 10, const Color(0xFFE0A526), const Color(0xFFE8588F));
      case 1:
        _balloon(canvas);
      default:
        canvas.drawPath(
          star(Offset.zero, 8, points: 5, inner: 0.45),
          fill(const Color(0xFFE9B63B)),
        );
    }
  }

  void _burst(Canvas canvas, Offset at, double r, Color color, Color tip) {
    const rays = 14;
    for (var i = 0; i < rays; i++) {
      final long = i.isEven;
      final end = at + Offset.fromDirection(2 * pi * i / rays, long ? r : r * 0.68);
      final start = at + Offset.fromDirection(2 * pi * i / rays, r * 0.28);
      canvas
        ..drawLine(start, end, line(long ? color : tip, max(0.9, r * 0.055), 0.9))
        ..drawCircle(end, max(0.9, r * 0.085), fill(long ? tip : color));
    }
  }

  void _balloon(Canvas canvas, [Color color = const Color(0xFF3F7FE0)]) {
    canvas
      ..drawPath(
        Path()
          ..moveTo(0, 5)
          ..quadraticBezierTo(-3, 7.5, 0, 10),
        line(color, 1),
      )
      ..drawOval(const Rect.fromLTRB(-6, -10, 6, 4), fill(color))
      ..drawPath(
        Path()..addPolygon(const [Offset(0, 3), Offset(-2, 6), Offset(2, 6)], true),
        fill(color),
      )
      ..drawOval(const Rect.fromLTRB(-3.6, -7.5, -1, -3), fill(const Color(0xFFFFFFFF), 0.55));
  }
}
