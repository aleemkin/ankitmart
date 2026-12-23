import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/format.dart';
import '../../../core/labels.dart';
import '../../../core/links.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import 'order_text.dart';

/// The order's status as an icon and words, never colour alone.
class StatusChip extends StatelessWidget {
  const StatusChip(this.status, {super.key});
  final OrderStatus status;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (background, foreground, icon) = switch (status) {
      OrderStatus.packed => (c.soft, c.onSoft, Icons.inventory_2_outlined),
      OrderStatus.outForDelivery => (c.warningSoft, c.warning, Icons.delivery_dining_rounded),
      OrderStatus.delivered => (c.successSoft, c.success, Icons.check_circle_rounded),
      OrderStatus.cancelled => (c.dangerSoft, c.danger, Icons.cancel_outlined),
      OrderStatus.confirmed => (c.soft, c.onSoft, Icons.thumb_up_alt_outlined),
      _ => (c.tile, c.ink, Icons.receipt_long_outlined),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(20)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 5,
        children: [
          Icon(icon, size: 15, color: foreground),
          Flexible(
            child: Text(
              orderStatusLabel(status),
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: foreground),
            ),
          ),
        ],
      ),
    );
  }
}

/// When it's due, with Express and overdue orders standing out.
class DueLine extends StatelessWidget {
  const DueLine(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final express = isExpress(order);
    final color = isOverdue(order)
        ? c.danger
        : express
        ? c.offer
        : c.ink2;
    return Row(
      spacing: 4,
      children: [
        Icon(express ? Icons.bolt_rounded : Icons.schedule_rounded, size: 17, color: color),
        Expanded(
          child: Text(
            dueText(order),
            style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: color),
          ),
        ),
      ],
    );
  }
}

/// The payment in a few words, coloured by whether there's something to do.
class PayLine extends StatelessWidget {
  const PayLine(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (:text, :tone) = paymentSummary(order);
    final (background, foreground, icon) = switch (tone) {
      PayTone.ok => (c.successSoft, c.success, Icons.check_circle_outline_rounded),
      PayTone.todo => (c.warningSoft, c.warning, Icons.payments_outlined),
      PayTone.bad => (c.dangerSoft, c.danger, Icons.error_outline_rounded),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(12)),
      child: Row(
        spacing: 8,
        children: [
          Icon(icon, size: 19, color: foreground),
          Expanded(
            child: Text(
              text,
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: foreground,
                fontFeatures: tabular,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Call the person receiving the order, and open the phone's map app at the delivery pin. Nothing
/// is shown for what's missing, such as after the customer deleted their account.
class ContactButtons extends StatelessWidget {
  const ContactButtons(this.address, {super.key});
  final OrderAddress address;

  static bool hasAny(OrderAddress address) => address.phone.isNotEmpty || address.location != null;

  @override
  Widget build(BuildContext context) {
    final style = OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10));
    final pin = address.location;
    return Row(
      spacing: 10,
      children: [
        if (address.phone.isNotEmpty)
          Expanded(
            child: OutlinedButton.icon(
              style: style,
              onPressed: () => callPhone(address.phone),
              icon: const Icon(Icons.call_outlined, size: 19),
              label: Text('Call', semanticsLabel: 'Call ${formatPhone(address.phone)}'),
            ),
          ),
        if (pin != null)
          Expanded(
            child: OutlinedButton.icon(
              style: style,
              onPressed: () => navigateTo(pin.lat.toDouble(), pin.lng.toDouble(), address.name),
              icon: const Icon(Icons.near_me_outlined, size: 19),
              label: const Text('Navigate'),
            ),
          ),
      ],
    );
  }
}
