import 'package:flutter/material.dart';

/// A plain house with soft corners and an open door. The icon sets have none without a chimney.
class HomeIcon extends StatelessWidget {
  const HomeIcon({super.key, required this.filled, required this.color, this.size = 25});
  final bool filled;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) =>
      CustomPaint(size: Size.square(size), painter: _House(filled, color));
}

class _House extends CustomPainter {
  const _House(this.filled, this.color);
  final bool filled;
  final Color color;

  /// On a 24 × 24 grid.
  static final _path = Path()
    ..moveTo(9.3, 20.6)
    ..lineTo(9.3, 15.6)
    ..arcToPoint(const Offset(14.7, 15.6), radius: const Radius.circular(2.7))
    ..lineTo(14.7, 20.6)
    ..lineTo(18, 20.6)
    ..quadraticBezierTo(20.4, 20.6, 20.4, 18.2)
    ..lineTo(20.4, 11)
    ..quadraticBezierTo(20.4, 9.7, 19.4, 8.9)
    ..lineTo(13.5, 3.8)
    ..quadraticBezierTo(12, 2.6, 10.5, 3.8)
    ..lineTo(4.6, 8.9)
    ..quadraticBezierTo(3.6, 9.7, 3.6, 11)
    ..lineTo(3.6, 18.2)
    ..quadraticBezierTo(3.6, 20.6, 6, 20.6)
    ..close();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 24);
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1.6
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;
    canvas.drawPath(_path, paint);
    if (filled) canvas.drawPath(_path, paint..style = PaintingStyle.fill);
  }

  @override
  bool shouldRepaint(_House old) => old.filled != filled || old.color != color;
}
