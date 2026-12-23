import 'dart:math';

import 'package:flutter/painting.dart';

import 'festival_art.dart';

/// Ganesha's face in single lines, as on an invitation card: crown, wide ears, calm eyes, the
/// trunk curling to one side. Drawn around (0, 0), about 90 wide and 96 high.
void paintGanesha(Canvas canvas, Paint pen) {
  final fine = Paint.from(pen)..strokeWidth = pen.strokeWidth * 0.7;
  final gold = fill(const Color(0xFFFFB11F));
  void both(void Function() draw) {
    draw();
    canvas
      ..save()
      ..scale(-1, 1);
    draw();
    canvas.restore();
  }

  // The crown: a band, a tall pointed dome, and its jewels.
  canvas
    ..drawPath(
      Path()
        ..moveTo(-19, -20)
        ..quadraticBezierTo(0, -28, 19, -20)
        ..lineTo(20, -26)
        ..quadraticBezierTo(0, -34.5, -20, -26)
        ..close(),
      pen,
    )
    ..drawPath(
      Path()
        ..moveTo(-18, -27)
        ..cubicTo(-19, -38, -6, -39, 0, -50)
        ..cubicTo(6, -39, 19, -38, 18, -27),
      pen,
    )
    ..drawPath(
      Path()
        ..moveTo(-9, -29.8)
        ..quadraticBezierTo(-6, -37, 0, -42)
        ..quadraticBezierTo(6, -37, 9, -29.8),
      fine,
    )
    ..drawCircle(const Offset(0, -34.5), 2.2, gold)
    ..drawCircle(const Offset(0, -51.5), 1.9, gold);
  for (final x in const [-12.0, -6.0, 0.0, 6.0, 12.0]) {
    canvas.drawCircle(Offset(x, -27.6 + x * x * 0.016), 1.1, gold);
  }

  both(() {
    canvas
      // The ear, and the fold inside it.
      ..drawPath(
        Path()
          ..moveTo(-19, -17)
          ..cubicTo(-30, -27, -46, -20, -45, -4)
          ..cubicTo(-44, 8, -36, 11, -32, 18)
          ..cubicTo(-28, 22, -20, 17, -17.5, 8),
        pen,
      )
      ..drawPath(
        Path()
          ..moveTo(-24, -13)
          ..cubicTo(-32, -18, -39, -12, -38, -3)
          ..cubicTo(-37, 4, -31, 6, -28.5, 11),
        fine,
      )
      // The side of the face.
      ..drawPath(
        Path()
          ..moveTo(-19, -20)
          ..cubicTo(-22, -8, -20, 4, -14, 12),
        pen,
      )
      // A calm, half-closed eye under its brow.
      ..drawPath(
        Path()
          ..moveTo(-15.5, -4)
          ..quadraticBezierTo(-10.5, -8.4, -6, -3.4)
          ..quadraticBezierTo(-11, -0.6, -15.5, -4),
        fine,
      )
      ..drawCircle(const Offset(-10.6, -4.2), 1.5, fill(pen.color))
      ..drawPath(
        Path()
          ..moveTo(-16.5, -9)
          ..quadraticBezierTo(-11, -13, -5.5, -9.4),
        fine,
      );
  });

  // The mark on the forehead.
  canvas
    ..drawPath(
      Path()
        ..moveTo(-4, -20)
        ..quadraticBezierTo(-3.4, -12.6, 0, -12.2)
        ..quadraticBezierTo(3.4, -12.6, 4, -20),
      fine,
    )
    ..drawCircle(const Offset(0, -16.6), 1.6, gold);

  _trunk(canvas, pen, fine);

  // One whole tusk and one broken one, as he is always shown.
  canvas
    ..drawPath(
      Path()
        ..moveTo(9.4, 10)
        ..quadraticBezierTo(13, 18, 20, 18.6)
        ..quadraticBezierTo(16, 13, 14, 11),
      pen,
    )
    ..drawPath(
      Path()
        ..moveTo(-8.6, 11)
        ..lineTo(-10.4, 16)
        ..lineTo(-14, 14.6)
        ..lineTo(-13.6, 11.4),
      pen,
    );
}

/// The trunk: a centre line that gets thinner, drawn as its two sides.
void _trunk(Canvas canvas, Paint pen, Paint fine) {
  final middle = Path()
    ..moveTo(0, 0)
    ..cubicTo(0, 14, 7, 24, 5, 34)
    ..cubicTo(3, 45, -15, 46, -17, 35)
    ..cubicTo(-18, 28, -9, 26, -8.4, 32);
  final metric = middle.computeMetrics().first;
  final left = <Offset>[], right = <Offset>[];
  const steps = 60;
  for (var i = 0; i <= steps; i++) {
    final k = i / steps;
    final tangent = metric.getTangentForOffset(metric.length * k)!;
    final half = 8.2 * pow(1 - k, 0.8) + 1.7;
    final side = Offset(-tangent.vector.dy, tangent.vector.dx) * half;
    left.add(tangent.position + side);
    right.add(tangent.position - side);
    if (i >= 10 && i <= 40 && i % 6 == 4) {
      canvas.drawLine(
        tangent.position + side * 0.55,
        tangent.position - side * 0.35,
        Paint.from(fine)..color = pen.color.withValues(alpha: 0.55),
      );
    }
  }
  final outline = Path()..addPolygon([...left, ...right.reversed], false);
  canvas.drawPath(outline, pen);
}
