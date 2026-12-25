import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../text/labels.dart';
import '../theme/app_colors.dart';
import '../theme/order_look.dart';

/// The top of an order's page: where it is now, in words, and its steps as a row of pictures.
class OrderHero extends StatelessWidget {
  const OrderHero({super.key, required this.status, required this.detail, this.child});
  final OrderStatus status;

  /// When it comes, or how it ended.
  final String detail;

  /// More about it, under the steps.
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final ended = status == OrderStatus.delivered || status == OrderStatus.cancelled;
    final colors = ended ? statusColors(c, status) : (background: c.soft, foreground: c.onSoft);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: colors.background, borderRadius: BorderRadius.circular(22)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            spacing: 12,
            children: [
              if (ended) Icon(statusIcon(status), size: 34, color: colors.foreground),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 2,
                  children: [
                    Text(
                      orderStatusLabel(status),
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                        color: colors.foreground,
                      ),
                    ),
                    Text(detail, style: TextStyle(fontSize: 13.5, height: 1.35, color: c.ink2)),
                  ],
                ),
              ),
            ],
          ),
          if (!ended) ...[const SizedBox(height: 16), _Steps(status)],
          ?child,
        ],
      ),
    );
  }
}

/// Bag, thumb, box, scooter, tick: joined by a line that's coloured as far as the order is.
class _Steps extends StatelessWidget {
  const _Steps(this.status);
  final OrderStatus status;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final reached = orderSteps.indexOf(status);
    return ExcludeSemantics(
      child: Row(
        children: [
          for (final (index, step) in orderSteps.indexed) ...[
            if (index > 0)
              Expanded(
                child: Container(
                  height: 3,
                  color: index <= reached ? c.primary : c.primary.withValues(alpha: 0.18),
                ),
              ),
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: index <= reached ? c.primary : c.card,
                // The step it's at stands out from those before it.
                border: index == reached
                    ? Border.all(
                        color: c.accent,
                        width: 2.5,
                        strokeAlign: BorderSide.strokeAlignOutside,
                      )
                    : null,
              ),
              child: Icon(
                statusIcon(step),
                size: 18,
                color: index <= reached ? c.onPrimary : c.ink3,
              ),
            ),
          ],
        ],
      ),
    );
  }
}
