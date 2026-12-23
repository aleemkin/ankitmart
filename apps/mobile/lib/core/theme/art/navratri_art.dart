import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import 'festival_art.dart';
import 'sprites.dart';

const _pink = Color(0xFFFF4F9A);
const _orange = Color(0xFFFF9838);
const _yellow = Color(0xFFFFD04F);
const _teal = Color(0xFF35CFC0);
const _silver = Color(0xFFEAF2FF);
const _wood = Color(0xFFB4532A);

/// Navratri: a twirling chaniya choli seen from above, with mirror-work, and crossed dandiya.
class NavratriArt extends FestivalArt {
  const NavratriArt();

  @override
  void still(Canvas canvas, ArtFrame f) {
    final u = f.u;
    fadedLeft(canvas, f, left: 0.45, () {
      _bandhani(canvas, Offset(f.w * 0.05, f.h + 30 * u), 46 * u);
      _bandhani(canvas, Offset(f.w * 0.42, f.h + 6 * u), 34 * u);
      _bandhani(canvas, Offset(f.w * 0.52, 0), 36 * u);
    });
  }

  @override
  void moving(Canvas canvas, ArtFrame f, double t) {
    final u = f.u;
    // One of the skirt's 24 panels per round, so it goes on without a jump.
    placed(canvas, Offset(f.w - 40 * u, f.h + 4 * u), u * 0.72, turn: 2 * pi / 24 * t, () {
      const box = Rect.fromLTRB(-106, -106, 106, 106);
      Sprites.draw(canvas, 'skirt', box, _skirt, density: 2);
      // Dimmed, so the header's white text and buttons stay clear in front of it.
      canvas.drawCircle(Offset.zero, 105, fill(const Color(0xFF3A1280), 0.26));
    });
    final beat = sin(2 * pi * t * 2) * 0.05;
    placed(canvas, Offset(f.w - 54 * u, f.h - 30 * u), u * 0.56, () {
      for (final (turn, color) in [(-0.72 - beat, _pink), (0.72 + beat, _teal)]) {
        placed(canvas, Offset.zero, 1, turn: turn, () {
          const box = Rect.fromLTRB(-9, -56, 9, 70);
          Sprites.draw(canvas, ('dandiya', color), box, (canvas) => _stick(canvas, color));
        });
      }
    });
  }

  static Swag _string(Size size) => Swag.fit(size.width, 130, 10);

  @override
  void bandStill(Canvas canvas, Size size) =>
      canvas.drawPath(_string(size).path, line(const Color(0xFF6A2BC2), 1.6));

  /// Embroidered flags with mirrors and tassels, moving in the air.
  @override
  void bandMoving(Canvas canvas, Size size, double t) {
    const cloths = [_pink, Color(0xFF6A2BC2), _orange, Color(0xFF13A99B)];
    final string = _string(size);
    final flags = string.count * 5;
    final width = size.width / flags;
    for (var i = 0; i < flags; i++) {
      if (i % 5 == 0) continue; // a flower's place
      final cloth = cloths[i % 4], half = width * 0.45;
      final swing = sin(2 * pi * (t * 4 + i * 0.13)) * 0.09;
      final box = Rect.fromLTRB(-half - 2, -2, half + 2, 40);
      hanging(canvas, string.at(i * width), 0, swing, cloth, ('flag', i % 4, half), box, (canvas) {
        final flag = Path()
          ..moveTo(-half, 0)
          ..lineTo(half, 0)
          ..lineTo(half, 14)
          ..lineTo(0, 29)
          ..lineTo(-half, 14)
          ..close();
        final hem = Path()
          ..moveTo(-half, 14)
          ..lineTo(0, 29)
          ..lineTo(half, 14);
        canvas
          ..drawPath(flag, fill(cloth))
          ..drawLine(Offset(-half, 3), Offset(half, 3), line(_yellow, 1.8))
          ..drawPath(hem, line(_yellow, 1.8));
        _mirror(canvas, const Offset(0, 13), 4);
        for (final x in const [-2.2, 0.0, 2.2]) {
          canvas.drawLine(const Offset(0, 30), Offset(x, 38), line(cloth, 1.4));
        }
        canvas.drawCircle(const Offset(0, 30), 1.9, fill(_yellow));
      });
    }
    for (var i = 0; i <= string.count; i++) {
      placed(
        canvas,
        Offset(i * string.each, 15),
        1.15,
        turn: 2 * pi / 8 * t * (i.isEven ? 2 : -2),
        () => drawMotif(canvas, i % 3),
      );
    }
  }

  @override
  void motif(Canvas canvas, int index) {
    final color = const [_pink, Color(0xFF6A2BC2), _orange][index % 3];
    around(canvas, 8, (_) {
      canvas.drawPath(petal(9.5, 3), fill(color));
      canvas.drawCircle(const Offset(0, -11), 0.9, fill(color));
    });
    _mirror(canvas, Offset.zero, 3.6);
  }

  /// Tie-dyed dots in rings.
  void _bandhani(Canvas canvas, Offset at, double r) => placed(canvas, at, r / 40, () {
    for (final (ring, count) in const [(8.0, 6), (16.0, 12), (24.0, 18), (32.0, 24), (40.0, 30)]) {
      final color = ring == 24 ? _yellow : _pink;
      around(canvas, count, (_) {
        canvas.drawCircle(Offset(0, -ring), 1.7, line(color, 1, 0.5));
      });
    }
    canvas.drawCircle(Offset.zero, 2.4, fill(_yellow, 0.6));
  });

  /// The spread skirt, 100 in radius: bands of cloth, embroidery, mirrors and a scalloped hem.
  void _skirt(Canvas canvas) {
    void band(double r, Color color) => canvas.drawCircle(Offset.zero, r, fill(color));
    around(canvas, 24, (i) {
      canvas.drawCircle(const Offset(0, -92), 12.2, fill(i.isEven ? _pink : _orange));
      canvas.drawCircle(const Offset(0, -97), 2.2, fill(_yellow));
    });
    band(93, const Color(0xFFC41E72));
    band(77, const Color(0xFF3B1386));
    band(59, const Color(0xFFD9541E));
    band(44, const Color(0xFF8E1767));
    around(canvas, 24, (i) {
      final triangle = Path()
        ..moveTo(-8, -78)
        ..lineTo(0, -91)
        ..lineTo(8, -78)
        ..close();
      canvas
        ..drawPath(triangle, fill(_yellow, 0.92))
        ..drawCircle(const Offset(0, -82), 1.7, fill(_pink))
        ..drawLine(const Offset(0, -44), const Offset(0, -20), line(_yellow, 0.7, 0.4))
        ..drawCircle(const Offset(0, -61.5), 1.2, fill(_teal));
      if (i.isEven) _mirror(canvas, const Offset(0, -69), 4.6);
      if (i.isOdd) {
        canvas
          ..drawPath(star(const Offset(0, -69), 4, inner: 0.4), fill(_teal))
          ..drawCircle(const Offset(0, -51.5), 2, fill(_yellow));
      } else {
        canvas.drawPath(star(const Offset(0, -51.5), 4.8, inner: 0.5), fill(_silver, 0.9));
      }
    });
    for (final r in const [93.0, 77.0, 59.0, 44.0]) {
      canvas.drawCircle(Offset.zero, r, line(_yellow, 1.3, 0.9));
    }
    around(canvas, 12, (_) => canvas.drawPath(petal(36, 7), fill(_pink, 0.75)));
    around(canvas, 12, turn: pi / 12, (_) => canvas.drawPath(petal(27, 5), fill(_orange, 0.95)));
    _mirror(canvas, Offset.zero, 9);
  }

  /// A small round mirror sewn on with thread.
  void _mirror(Canvas canvas, Offset at, double r) {
    canvas
      ..drawCircle(at, r * 1.3, fill(_yellow))
      ..drawCircle(
        at,
        r,
        Paint()
          ..shader = ui.Gradient.linear(
            at - Offset(r, r),
            at + Offset(r, r),
            const [Color(0xFFFFFFFF), Color(0xFF9DB7E8), _silver],
            const [0, 0.55, 1],
          ),
      );
  }

  /// One dandiya through (0, 0): a painted stick with thread bands and a tassel.
  void _stick(Canvas canvas, Color band) => placed(canvas, Offset.zero, 1, () {
    const half = 54.0;
    RRect bar(double from, double to, double width) => RRect.fromRectAndRadius(
      Rect.fromLTRB(-width / 2, from, width / 2, to),
      Radius.circular(width / 2),
    );
    canvas
      ..drawRRect(
        bar(-half, half, 7).shift(const Offset(2, 3)),
        fill(const Color(0xFF12052E), 0.35),
      )
      ..drawRRect(
        bar(-half, half, 7),
        Paint()
          ..shader = ui.Gradient.linear(
            const Offset(-3.5, 0),
            const Offset(3.5, 0),
            const [Color(0xFFE98A4B), _wood, Color(0xFF7C2F16)],
            const [0, 0.5, 1],
          ),
      );
    for (final y in const [-46.0, -34.0, -22.0, 16.0, 28.0, 40.0]) {
      canvas
        ..drawRect(Rect.fromLTWH(-3.5, y, 7, 5), fill(band))
        ..drawRect(Rect.fromLTWH(-3.5, y + 5, 7, 1.6), fill(_yellow));
    }
    for (final x in const [-4.0, -1.4, 1.4, 4.0]) {
      canvas.drawLine(const Offset(0, half), Offset(x, half + 13), line(band, 1.5));
    }
    canvas.drawCircle(const Offset(0, half), 3.4, fill(_yellow));
  });
}
