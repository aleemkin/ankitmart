import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import '../festivals.dart';

/// The festival's greeting as a drawn title: its own lettering, filled with the festival's colours,
/// standing a little off the header. A light passes over it now and then, unless the phone's
/// animations are off. It shrinks to fit, and is empty for classic.
class Greeting extends StatefulWidget {
  const Greeting({super.key, required this.look, this.size = 33, this.moving = false});
  final AppLook look;
  final double size;
  final bool moving;

  @override
  State<Greeting> createState() => _GreetingState();
}

class _GreetingState extends State<Greeting> with SingleTickerProviderStateMixin {
  late final _light = AnimationController(vsync: this, duration: const Duration(seconds: 5));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _play();
  }

  @override
  void didUpdateWidget(Greeting old) {
    super.didUpdateWidget(old);
    _play();
  }

  void _play() {
    if (!widget.moving || !widget.look.isFestival || MediaQuery.disableAnimationsOf(context)) {
      _light.value = 0;
    } else if (!_light.isAnimating) {
      _light.repeat();
    }
  }

  @override
  void dispose() {
    _light.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.look.isFestival) return const SizedBox.shrink();
    final painter = _GreetingPainter(widget.look, widget.size, _light);
    return Semantics(
      header: true,
      label: widget.look.greeting,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.centerLeft,
        child: RepaintBoundary(
          child: CustomPaint(size: painter.measure(), painter: painter),
        ),
      ),
    );
  }
}

/// The fill of each greeting: its colours, and whether they run across it or from top to bottom.
(List<Color>, {bool across}) _fill(AppLook look) => switch (look) {
  AppLook.holi => (
    const [Color(0xFFFFE45C), Color(0xFFFFB0D8), Color(0xFF7CF3EA), Color(0xFFFFE45C)],
    across: true,
  ),
  AppLook.eid => (const [Color(0xFFFFF8DC), Color(0xFFF3D98F), Color(0xFFDDB454)], across: false),
  AppLook.navratri => (
    const [Color(0xFFFFFFFF), Color(0xFFFFB6D6), Color(0xFFFFD88A)],
    across: true,
  ),
  AppLook.christmas => (
    const [Color(0xFFFFFFFF), Color(0xFFF3FAFF), Color(0xFFFFC9C4)],
    across: false,
  ),
  AppLook.newYear => (
    const [Color(0xFFFFE9B0), Color(0xFFFFFFFF), Color(0xFFF7CE74)],
    across: true,
  ),
  _ => (const [Color(0xFFFFF7D0), Color(0xFFFFD25E), Color(0xFFFFAF45)], across: false),
};

class _GreetingPainter extends CustomPainter {
  _GreetingPainter(this.look, this.size, this.light) : super(repaint: light);
  final AppLook look;
  final double size;
  final Animation<double> light;

  static const _depth = 2.5;

  TextPainter _text(Paint paint) => TextPainter(
    text: TextSpan(
      text: look.greeting,
      style: TextStyle(
        fontFamily: 'Greeting-${look.name}',
        fontSize: size,
        height: 1.25,
        foreground: paint,
      ),
    ),
    textDirection: TextDirection.ltr,
  )..layout();

  Size measure() {
    final text = _text(Paint());
    // Swashes reach a little past the text's own box.
    return Size(text.width + 6, text.height + _depth);
  }

  void _paint(Canvas canvas, Paint paint, [Offset at = Offset.zero]) =>
      _text(paint).paint(canvas, at + const Offset(2, 0));

  @override
  void paint(Canvas canvas, Size box) {
    final shade = Color.lerp(look.colors.header.first, Colors.black, 0.55)!;
    // A soft shadow, then the letters' side, then their face.
    _paint(
      canvas,
      Paint()
        ..color = Colors.black.withValues(alpha: 0.45)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 5),
      const Offset(0, _depth + 1),
    );
    for (final y in const [_depth, _depth * 0.5]) {
      _paint(canvas, Paint()..color = shade, Offset(0, y));
    }
    final (colors, :across) = _fill(look);
    _paint(
      canvas,
      Paint()
        ..shader = ui.Gradient.linear(
          across ? Offset.zero : Offset(0, box.height * 0.2),
          across ? Offset(box.width, 0) : Offset(0, box.height * 0.85),
          colors,
          [for (var i = 0; i < colors.length; i++) i / (colors.length - 1)],
        ),
    );
    // The light takes a quarter of the time to pass, and rests for the remainder.
    final t = light.value * 4;
    if (t <= 0 || t >= 1) return;
    final x = -40 + (box.width + 80) * t;
    _paint(
      canvas,
      Paint()
        ..shader = ui.Gradient.linear(
          Offset(x - 26, 0),
          Offset(x + 26, 14),
          const [Color(0x00FFFFFF), Color(0xF2FFFFFF), Color(0x00FFFFFF)],
          const [0, 0.5, 1],
        ),
    );
  }

  @override
  bool shouldRepaint(_GreetingPainter old) => old.look != look || old.size != size;
}
