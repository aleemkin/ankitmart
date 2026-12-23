import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// An order on the map, with its number in the list. Express ones have a bolt and another colour.
class OrderPin extends StatelessWidget {
  const OrderPin({
    super.key,
    required this.number,
    required this.express,
    required this.selected,
    required this.label,
    required this.onTap,
  });

  final int number;
  final bool express, selected;

  /// Who and when, for screen readers.
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final color = selected
        ? c.ink
        : express
        ? c.offer
        : c.primary;
    final ink = selected || express ? c.card : c.onPrimary;
    return Semantics(
      button: true,
      label: 'Order $number: $label',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            Container(
              constraints: const BoxConstraints(minWidth: 34),
              height: 34,
              padding: const EdgeInsets.symmetric(horizontal: 7),
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(17),
                border: Border.all(color: c.card, width: 2.5),
                boxShadow: [BoxShadow(color: c.ink.withValues(alpha: 0.3), blurRadius: 6)],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  if (express) Icon(Icons.bolt_rounded, size: 14, color: ink),
                  Text(
                    '$number',
                    textScaler: TextScaler.noScaling, // the pin has one size at every zoom
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: ink),
                  ),
                ],
              ),
            ),
            Container(width: 3, height: 10, color: color),
          ],
        ),
      ),
    );
  }
}

/// Where the admin is.
class HerePin extends StatelessWidget {
  const HerePin({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      label: 'You are here',
      child: Container(
        decoration: BoxDecoration(
          color: c.card,
          shape: BoxShape.circle,
          boxShadow: [BoxShadow(color: c.ink.withValues(alpha: 0.35), blurRadius: 8)],
        ),
        child: Icon(Icons.navigation_rounded, size: 20, color: c.ink),
      ),
    );
  }
}
