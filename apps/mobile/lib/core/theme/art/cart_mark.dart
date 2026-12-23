import 'dart:math';

import 'package:flutter/material.dart';

import '../festivals.dart';
import 'festival_art.dart';

/// The shop's cart, drawn in code from the website's brand/mark.png so it can change with the festival: it
/// carries lit diyas for Diwali, modaks for Ganesh Chaturthi, and so on. With [moving] it drives, and
/// small festival things hop out of it, unless the phone's animations are off.
class CartMark extends StatefulWidget {
  const CartMark({
    super.key,
    required this.look,
    required this.width,
    this.moving = false,
    this.onDark = false,
  });
  final AppLook look;

  /// On a coloured background: the frame is white, so the cart stands out without a plate.
  final bool onDark;

  /// The cart's width. What it carries may stick out at the top.
  final double width;
  final bool moving;

  double get height => width * _box.height / _box.width;

  @override
  State<CartMark> createState() => _CartMarkState();
}

class _CartMarkState extends State<CartMark> with SingleTickerProviderStateMixin {
  late final _motion = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2600),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _play();
  }

  @override
  void didUpdateWidget(CartMark old) {
    super.didUpdateWidget(old);
    _play();
  }

  void _play() {
    if (!widget.moving || MediaQuery.disableAnimationsOf(context)) {
      _motion.value = 0;
    } else if (!_motion.isAnimating) {
      _motion.repeat();
    }
  }

  @override
  void dispose() {
    _motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: RepaintBoundary(
      child: CustomPaint(
        size: Size(widget.width, widget.height),
        painter: CartPainter(widget.look, _motion, onDark: widget.onDark),
      ),
    ),
  );
}

/// The cart in the logo's own measures, with the speed lines on its left.
const _box = Rect.fromLTRB(1, 32, 166, 121.5);

const _orange = Color(0xFFFA6800);
const _frame = Color(0xFFD93A05);

/// Draws the cart, as wide as its canvas. [load] makes what it carries bigger, for small icons.
class CartPainter extends CustomPainter {
  CartPainter(this.look, this.motion, {required this.onDark, this.load = 1})
    : super(repaint: motion);
  final AppLook look;
  final bool onDark;
  final double load;
  final Animation<double> motion;

  @override
  void paint(Canvas canvas, Size size) {
    final t = motion.value;
    canvas
      ..save()
      ..scale(size.width / _box.width)
      ..translate(-_box.left, -_box.top);
    _lines(canvas, t);
    // Two small bumps in the road each time round.
    canvas.translate(0, -3 * pow(sin(2 * pi * t), 2).toDouble());
    if (FestivalArt.of(look) case final art?) _cargo(canvas, art, t);
    _cart(canvas);
    canvas.restore();
  }

  void _lines(Canvas canvas, double t) {
    final c = look.colors;
    final colors = switch ((onDark, look.isFestival)) {
      (true, true) => [c.accent, Colors.white, c.accent],
      (true, false) => const [Color(0xFFFF9A4D), Colors.white, Color(0xFF8FE0A9)],
      (false, true) => [c.primary, c.accent, c.header.first],
      (false, false) => const [_orange, Colors.white, Color(0xFF1F8038)],
    };
    for (final (i, (left, y, right)) in const [
      (1.0, 57.0, 72.0),
      (8.0, 73.5, 74.0),
      (21.0, 89.8, 77.0),
    ].indexed) {
      final length =
          (right - left) * (1 - 0.3 * pow(sin(pi * (t * 2 + i / 3)), 2) * (t == 0 ? 0 : 1));
      final path = Path()
        ..moveTo(right - length, y + 1)
        ..lineTo(right - 4, y - 4.8)
        ..arcToPoint(Offset(right - 4, y + 5), radius: const Radius.circular(5))
        ..close();
      canvas.drawPath(path, fill(colors[i]));
      if (!onDark && colors[i] == Colors.white) {
        canvas.drawPath(path, line(const Color(0xFFDCD2C0), 1));
      }
    }
  }

  /// The festival's small drawings: three in the cart, and some that hop out and fade.
  void _cargo(Canvas canvas, FestivalArt art, double t) {
    if (t > 0) {
      for (var i = 0; i < 3; i++) {
        final p = (t + i / 3) % 1;
        final at = Offset(122 + (i - 1) * 46 * p, 34 - 52 * sin(pi * p * 0.75));
        canvas.saveLayer(null, fill(Colors.black, sin(pi * p)));
        placed(canvas, at, 1.1, () => art.motif(canvas, i + 1), turn: (i - 1) * p * 1.6);
        canvas.restore();
      }
    }
    for (final (i, (x, y, scale)) in const [
      (103.0, 42.0, 1.7),
      (146.0, 40.0, 1.7),
      (124.0, 33.0, 2.5),
    ].indexed) {
      final hop = 5 * pow(sin(pi * (t * 2 + i / 3)), 2) * (t == 0 ? 0 : 1);
      placed(
        canvas,
        Offset(x, y - hop - (load - 1) * 12),
        scale * load,
        () => art.motif(canvas, i == 2 ? 0 : i + 1),
      );
    }
  }

  void _cart(Canvas canvas) {
    final edge = onDark ? Colors.white : _frame;
    final frame = line(edge, 6);
    final wheel = line(edge, 5);
    canvas
      ..drawPath(
        Path()..addPolygon(const [
          Offset(88, 52),
          Offset(160, 52),
          Offset(151, 88),
          Offset(98, 92),
        ], true),
        fill(_orange),
      )
      ..drawPath(
        Path()
          ..moveTo(67, 38)
          ..lineTo(80, 42)
          ..quadraticBezierTo(83, 43, 84, 46)
          ..lineTo(96, 92),
        frame,
      )
      ..drawPath(
        Path()
          ..moveTo(94, 94)
          ..lineTo(149, 87.5)
          ..quadraticBezierTo(151.5, 87, 152.3, 84.5)
          ..lineTo(157.6, 54),
        frame,
      )
      ..drawPath(
        Path()
          ..moveTo(96, 93.5)
          ..quadraticBezierTo(87, 95, 87.5, 101)
          ..quadraticBezierTo(88, 107.5, 95, 107.5)
          ..lineTo(149, 107.5),
        frame,
      )
      ..drawPath(
        Path()
          ..moveTo(101, 104)
          ..lineTo(116.5, 70)
          ..quadraticBezierTo(120, 65, 123.5, 70)
          ..lineTo(133, 88),
        frame,
      )
      ..drawLine(const Offset(133.5, 97.5), const Offset(138, 107), frame);
    if (!onDark) {
      canvas.drawPath(
        Path()..addPolygon(const [Offset(119.8, 74), Offset(128, 87), Offset(112, 89)], true),
        fill(Colors.white),
      );
    }
    // The logo's flag gives its place to what a festival cart carries.
    if (!look.isFestival) {
      canvas.drawPath(
        Path()..addPolygon(const [
          Offset(139, 32),
          Offset(166, 32),
          Offset(160, 53),
          Offset(154, 53),
          Offset(156, 45.7),
          Offset(137, 45.7),
          Offset(145, 39),
        ], true),
        fill(_orange),
      );
    }
    for (final x in const [100.0, 137.0]) {
      canvas
        ..drawCircle(Offset(x, 112.5), 6.5, fill(onDark ? look.colors.header.last : Colors.white))
        ..drawCircle(Offset(x, 112.5), 6.5, wheel);
    }
  }

  @override
  bool shouldRepaint(CartPainter old) => old.look != look || old.onDark != onDark;
}
