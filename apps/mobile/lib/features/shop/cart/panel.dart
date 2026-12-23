import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// A white card with a title: one part of the cart, checkout or an order.
class Panel extends StatelessWidget {
  const Panel({super.key, this.title, required this.child});
  final String? title;
  final Widget child;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: context.colors.card,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: context.colors.border),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (title != null) ...[
          Semantics(
            header: true,
            child: Text(title!, style: Theme.of(context).textTheme.titleMedium),
          ),
          const SizedBox(height: 12),
        ],
        child,
      ],
    ),
  );
}
