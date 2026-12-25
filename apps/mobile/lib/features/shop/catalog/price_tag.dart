import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// The price as a paper tag on a shop's shelf edge. On offer, the MRP and the rupees saved are
/// printed beside it, because in a grocery shop people count rupees, not percents.
/// It shrinks to fit when the prices are very long.
class PriceTag extends StatelessWidget {
  const PriceTag({super.key, required this.price, required this.mrp, this.large = false});
  final int price, mrp;

  /// The product page's bigger copy.
  final bool large;

  /// How tall a small one is, at the phone's text size.
  static double height(BuildContext context) =>
      (MediaQuery.textScalerOf(context).scale(14) * 1.2).ceil() + 8;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    // The point with its hole grows with the text.
    final point = MediaQuery.textScalerOf(context).scale(large ? 25 : 14.5);
    final small = TextStyle(
      fontSize: large ? 14 : 10.5,
      height: 1.2,
      fontWeight: FontWeight.w500,
      color: c.ink3,
      fontFeatures: tabular,
    );
    return Semantics(
      label: priceLabel(price, mrp),
      excludeSemantics: true,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.centerLeft,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: large ? 10 : 5,
          children: [
            CustomPaint(
              painter: _TagPainter(c.accent),
              child: Padding(
                padding: large
                    ? EdgeInsets.fromLTRB(point, 6, 13, 6)
                    : EdgeInsets.fromLTRB(point, 3, 7, 3),
                child: Text(
                  formatPaise(price),
                  maxLines: 1,
                  style: TextStyle(
                    fontSize: large ? 25 : 14,
                    height: 1.2,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                    color: c.onAccent,
                    fontFeatures: tabular,
                  ),
                ),
              ),
            ),
            if (mrp > price)
              Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    formatPaise(mrp),
                    maxLines: 1,
                    style: small.copyWith(
                      decoration: TextDecoration.lineThrough,
                      decorationColor: c.ink3,
                    ),
                  ),
                  Text(
                    'Save ${formatPaise(mrp - price)}',
                    maxLines: 1,
                    style: small.copyWith(color: c.offer, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

/// How a screen reader says a price.
String priceLabel(int price, int mrp) => mrp > price
    ? '${formatPaise(price)}, MRP ${formatPaise(mrp)}, save ${formatPaise(mrp - price)}'
    : formatPaise(price);

/// A tag cut to a point on the left, with the hole its string goes through.
class _TagPainter extends CustomPainter {
  const _TagPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final Size(width: w, height: h) = size;
    final cut = h * 0.3;
    const r = Radius.circular(4);
    final tag = Path()
      ..moveTo(cut, 0)
      ..lineTo(w - 4, 0)
      ..arcToPoint(Offset(w, 4), radius: r)
      ..lineTo(w, h - 4)
      ..arcToPoint(Offset(w - 4, h), radius: r)
      ..lineTo(cut, h)
      ..quadraticBezierTo(cut * 0.75, h, cut * 0.55, h - cut * 0.5)
      ..lineTo(cut * 0.15, h / 2 + cut * 0.5)
      ..quadraticBezierTo(-cut * 0.15, h / 2, cut * 0.15, h / 2 - cut * 0.5)
      ..lineTo(cut * 0.55, cut * 0.5)
      ..quadraticBezierTo(cut * 0.75, 0, cut, 0)
      ..close();
    final hole = Path()
      ..addOval(Rect.fromCircle(center: Offset(h * 0.36, h / 2), radius: h * 0.095));
    canvas.drawPath(Path.combine(PathOperation.difference, tag, hole), Paint()..color = color);
  }

  @override
  bool shouldRepaint(_TagPainter old) => old.color != color;
}
