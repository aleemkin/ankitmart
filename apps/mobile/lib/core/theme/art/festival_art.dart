import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/painting.dart';

import '../festivals.dart';
import 'sprites.dart';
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

  /// One small drawing around (0, 0), about 20 wide, for the logo's cart and the opening. Use
  /// [drawMotif] to show it.
  void motif(Canvas canvas, int index);

  /// [motif] as a kept picture.
  void drawMotif(Canvas canvas, int index, {double alpha = 1}) => Sprites.draw(
    canvas,
    (runtimeType, 'motif', index),
    const Rect.fromLTRB(-16, -20, 16, 16),
    (canvas) => motif(canvas, index),
    density: 5,
    alpha: alpha,
  );

  /// The decoration that hangs or stands across the page between two sections, on a light ground and
  /// [bandHeight] high: first what never moves, then what does, with [t] as in [moving].
  void bandStill(Canvas canvas, Size size);
  void bandMoving(Canvas canvas, Size size, double t);
  static const bandHeight = 58.0;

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

/// A soft light, strongest in the middle. One white light is kept, and tinted.
void glow(Canvas canvas, Offset at, double radius, Color color, double alpha) {
  if (radius <= 0 || alpha <= 0) return;
  canvas.drawImageRect(
    _light,
    const Rect.fromLTWH(0, 0, 128, 128),
    Rect.fromCircle(center: at, radius: radius),
    Paint()
      ..filterQuality = FilterQuality.low
      ..colorFilter = ColorFilter.mode(color.withValues(alpha: alpha.clamp(0, 1)), BlendMode.srcIn),
  );
}

final ui.Image _light = () {
  final recorder = ui.PictureRecorder();
  const middle = Offset(64, 64), white = Color(0xFFFFFFFF);
  Canvas(recorder).drawCircle(
    middle,
    64,
    Paint()
      ..shader = ui.Gradient.radial(
        middle,
        64,
        [white, white.withValues(alpha: 0.35), white.withValues(alpha: 0)],
        const [0, 0.45, 1],
      ),
  );
  return recorder.endRecording().toImageSync(128, 128);
}();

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

/// A string hung across the page in [count] bows, each [drop] deep.
class Swag {
  const Swag(this.width, this.count, this.drop, {this.top = 1});
  final double width, drop, top;
  final int count;

  /// As many bows as look right on this width.
  Swag.fit(this.width, double each, this.drop, {this.top = 1})
    : count = max(2, (width / each).round());

  double get each => width / count;

  Offset at(double x) {
    final k = (x / each) % 1;
    return Offset(x, top + 4 * k * (1 - k) * drop);
  }

  Path get path {
    final path = Path()..moveTo(0, top);
    for (var i = 0; i < count; i++) {
      path.relativeQuadraticBezierTo(each / 2, drop * 2, each, 0);
    }
    return path;
  }
}

/// Something that hangs from [from] on a [cord], swinging a little: the kept picture [key], drawn
/// inside [box] with its hook at (0, 0).
void hanging(
  Canvas canvas,
  Offset from,
  double cord,
  double swing,
  Color color,
  Object key,
  Rect box,
  void Function(Canvas canvas) draw, {
  double scale = 1,
  double alpha = 1,
}) => placed(canvas, from, 1, turn: swing, () {
  if (cord > 0) canvas.drawLine(Offset.zero, Offset(0, cord), line(color, 1));
  placed(canvas, Offset(0, cord), scale, () {
    Sprites.draw(canvas, key, box, draw, alpha: alpha);
  });
});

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
