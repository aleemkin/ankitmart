import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/labels.dart';
import '../../../core/theme/app_colors.dart';

/// The order's status as an icon and words, never colour alone.
class StatusBadge extends StatelessWidget {
  const StatusBadge(this.status, {super.key});
  final OrderStatus status;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (background, foreground, icon) = switch (status) {
      OrderStatus.placed ||
      OrderStatus.unknownDefaultOpenApi => (c.tile, c.ink, Icons.radio_button_checked_rounded),
      OrderStatus.confirmed => (c.soft, c.onSoft, Icons.radio_button_checked_rounded),
      OrderStatus.packed => (c.soft, c.onSoft, Icons.inventory_2_outlined),
      OrderStatus.outForDelivery => (c.warningSoft, c.warning, Icons.delivery_dining_rounded),
      OrderStatus.delivered => (c.successSoft, c.success, Icons.check_circle_outline_rounded),
      OrderStatus.cancelled => (c.dangerSoft, c.danger, Icons.cancel_outlined),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(20)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 4,
        children: [
          Icon(icon, size: 15, color: foreground),
          Flexible(
            child: Text(
              orderStatusLabel(status),
              style: TextStyle(color: foreground, fontSize: 12.5, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}
