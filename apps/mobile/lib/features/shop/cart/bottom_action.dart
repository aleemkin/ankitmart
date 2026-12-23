import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// Keeps the page's main button in reach at the bottom of the screen, above the phone's own bar.
class BottomAction extends StatelessWidget {
  const BottomAction({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: context.colors.card,
      border: Border(top: BorderSide(color: context.colors.border)),
    ),
    child: SafeArea(
      top: false,
      child: Padding(padding: const EdgeInsets.fromLTRB(16, 12, 16, 12), child: child),
    ),
  );
}
