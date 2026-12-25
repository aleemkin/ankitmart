import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Today in two or three numbers, each with what it counts under it.
class Totals extends StatelessWidget {
  const Totals(this.numbers, {super.key});
  final List<(String number, String label)> numbers;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: IntrinsicHeight(
        child: Row(
          children: [
            for (final (index, (number, label)) in numbers.indexed) ...[
              if (index > 0) const VerticalDivider(width: 1),
              Expanded(
                child: MergeSemantics(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 6),
                    child: Column(
                      children: [
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            number,
                            style: const TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w600,
                              fontFeatures: tabular,
                            ),
                          ),
                        ),
                        Text(
                          label,
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 12.5, color: context.colors.ink2),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    ),
  );
}
