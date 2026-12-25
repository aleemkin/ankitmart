import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/text/labels.dart';
import '../../../core/theme/app_colors.dart';

/// Placed → Confirmed → Packed → Out for delivery → Delivered, with when each happened.
class OrderTimeline extends StatelessWidget {
  const OrderTimeline(this.order, {super.key});
  final Order order;

  @override
  Widget build(BuildContext context) {
    final at = {for (final change in order.statusHistory) change.status: change.at};
    final cancelled = order.status == OrderStatus.cancelled;
    final reached = cancelled
        ? orderSteps.where(at.containsKey).toList()
        : orderSteps.take(orderSteps.indexOf(order.status) + 1).toList();
    final steps = cancelled ? [...reached, OrderStatus.cancelled] : orderSteps;
    return Column(
      children: [
        for (final (index, step) in steps.indexed)
          _Step(
            step: step,
            at: at[step],
            done: cancelled || reached.contains(step),
            current: !cancelled && step == order.status,
            next: index == steps.length - 1
                ? null
                : cancelled || reached.contains(steps[index + 1]),
          ),
      ],
    );
  }
}

class _Step extends StatelessWidget {
  const _Step({
    required this.step,
    required this.at,
    required this.done,
    required this.current,
    required this.next,
  });

  final OrderStatus step;
  final DateTime? at;
  final bool done, current;

  /// Whether the step after this one is done, or null for the last one.
  final bool? next;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final cancel = step == OrderStatus.cancelled;
    final color = cancel ? c.danger : c.primary;
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          Column(
            children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: done ? color : c.card,
                  border: Border.all(color: done ? color : c.border, width: 2),
                  boxShadow: [if (current) BoxShadow(color: c.soft, spreadRadius: 4)],
                ),
                child: done
                    ? Icon(
                        cancel ? Icons.close_rounded : Icons.check_rounded,
                        size: 17,
                        color: cancel ? c.card : c.onPrimary,
                      )
                    : null,
              ),
              if (next != null)
                Expanded(
                  child: Container(
                    width: 2,
                    margin: const EdgeInsets.symmetric(vertical: 4),
                    color: next! ? c.primary : c.border,
                  ),
                ),
            ],
          ),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(top: 3, bottom: next == null ? 0 : 24),
              child: MergeSemantics(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      orderStatusLabel(step),
                      semanticsLabel: '${orderStatusLabel(step)}${current ? ' (current)' : ''}',
                      style: TextStyle(fontWeight: FontWeight.w700, color: done ? c.ink : c.ink3),
                    ),
                    if (at != null)
                      Text(formatDateTime(at!), style: Theme.of(context).textTheme.bodySmall),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
