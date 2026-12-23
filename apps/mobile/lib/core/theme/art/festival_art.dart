import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import '../festivals.dart';
import 'christmas_art.dart';
import 'diwali_art.dart';
import 'eid_art.dart';
import 'ganesh_art.dart';
import 'holi_art.dart';
import 'navratri_art.dart';
import 'new_year_art.dart';

/// Where a header's art goes. [top] is the status bar's height and [ground] the part at the bottom
/// that the child covers, so [h] is the line that lamps and arches stand on. The unit [u] makes the
/// drawings fit: about 66 of them lie between the header's first row of text and the ground.
class ArtFrame {
  ArtFrame(this.size, {this.top = 0, double ground = 0, double? unit})
    : h = size.height - ground,
      u = unit ?? ((size.height - ground - top - 66) / 66).clamp(0.6, 1.25);

  final Size size;
  final double top, h, u;
  double get w => size.width;
}

/// One festival's drawings. The strong parts stay low and on the right, because the shop's name and
/// its cart are on the left, and the delivery area at the top.
abstract class FestivalArt {
  const FestivalArt();

  /// What never moves, painted once.
  void still(Canvas canvas, ArtFrame f);

  /// What moves gently. [t] runs from 0 to 1 and starts again, so motion must end where it began.
  void moving(Canvas canvas, ArtFrame f, double t);

  /// One small drawing around (0, 0), about 20 wide, for the strip between two sections.
  void motif(Canvas canvas, int index);

  static FestivalArt? of(AppLook look) => switch (look) {
    AppLook.classic => null,
    AppLook.holi => const HoliArt(),
    AppLook.eid => const EidArt(),
    AppLook.ganesh => const GaneshArt(),
    AppLook.navratri => const NavratriArt(),
    AppLook.diwali => const DiwaliArt(),
    AppLook.christmas => const ChristmasArt(),
    AppLook.newYear => const NewYearArt(),
  };
}

Paint fill(Color color, [double alpha = 1]) => Paint()..color = color.withValues(alpha: alpha);

Paint line(Color color, double width, [double alpha = 1]) => Paint()
  ..color = color.withValues(alpha: alpha)
  ..style = PaintingStyle.stroke
  ..strokeWidth = width
  ..strokeCap = StrokeCap.round
  ..strokeJoin = StrokeJoin.round;

/// A soft light, strongest in the middle.
void glow(Canvas canvas, Offset at, double radius, Color color, double alpha) => canvas.drawCircle(
  at,
  radius,
  Paint()
    ..shader = ui.Gradient.radial(
      at,
      radius,
      [
        color.withValues(alpha: alpha),
        color.withValues(alpha: alpha * 0.35),
        color.withValues(alpha: 0),
      ],
      const [0, 0.45, 1],
    ),
);

/// A star with [points] rays, for night skies and tiles.
Path star(Offset at, double radius, {int points = 4, double inner = 0.36, double turn = 0}) {
  final path = Path();
  for (var i = 0; i < points * 2; i++) {
    final p =
        at +
        Offset.fromDirection(turn - pi / 2 + i * pi / points, i.isEven ? radius : radius * inner);
    i == 0 ? path.moveTo(p.dx, p.dy) : path.lineTo(p.dx, p.dy);
  }
  return path..close();
}

/// A petal or leaf from (0, 0) up to (0, -[length]).
Path petal(double length, double width) => Path()
  ..cubicTo(-width, -length * 0.35, -width * 0.6, -length * 0.8, 0, -length)
  ..cubicTo(width * 0.6, -length * 0.8, width, -length * 0.35, 0, 0)
  ..close();

/// Draws the same thing [count] times around (0, 0).
void around(Canvas canvas, int count, void Function(int index) draw, {double turn = 0}) {
  canvas.save();
  canvas.rotate(turn);
  for (var i = 0; i < count; i++) {
    draw(i);
    canvas.rotate(2 * pi / count);
  }
  canvas.restore();
}

/// Draws with (0, 0) at [at], made [scale] times bigger.
void placed(Canvas canvas, Offset at, double scale, void Function() draw, {double turn = 0}) {
  canvas
    ..save()
    ..translate(at.dx, at.dy)
    ..rotate(turn)
    ..scale(scale);
  draw();
  canvas.restore();
}

/// Fades what [draw] paints towards the left, where the header's text is.
void fadedLeft(
  Canvas canvas,
  ArtFrame f,
  void Function() draw, {
  double left = 0.2,
  double until = 0.7,
}) {
  final all = Offset.zero & f.size;
  canvas.saveLayer(all, Paint());
  draw();
  canvas
    ..drawRect(
      all,
      Paint()
        ..blendMode = BlendMode.dstIn
        ..shader = ui.Gradient.linear(Offset(f.w * 0.3, 0), Offset(f.w * until, 0), [
          Color.fromRGBO(0, 0, 0, left),
          const Color(0xFF000000),
        ]),
    )
    ..restore();
}
