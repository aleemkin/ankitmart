import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/format.dart';
import '../../../core/labels.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import 'order_parts.dart';
import 'order_text.dart';

/// A white box with a heading.
class Panel extends StatelessWidget {
  const Panel({super.key, required this.title, required this.children});
  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 10,
        children: [
          Semantics(
            header: true,
            child: Text(title, style: Theme.of(context).textTheme.titleMedium),
          ),
          ...children,
        ],
      ),
    ),
  );
}

/// A name on the left and its value on the right.
class DetailRow extends StatelessWidget {
  const DetailRow(this.label, this.value, {super.key, this.bold = false});
  final String label, value;
  final bool bold;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 16,
    children: [
      Text(
        label,
        style: bold
            ? const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)
            : TextStyle(color: context.colors.ink2),
      ),
      Expanded(
        child: Text(
          value,
          textAlign: TextAlign.right,
          style: TextStyle(
            fontSize: bold ? 16 : null,
            fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
            fontFeatures: tabular,
          ),
        ),
      ),
    ],
  );
}

/// Who ordered, and who and where it goes to.
class CustomerPanel extends StatelessWidget {
  const CustomerPanel(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final customer = order.customer;
    final address = order.address;
    final phone = customer.phone.isEmpty ? '' : formatPhone(customer.phone);
    final deliverTo = [
      address.name,
      if (address.phone.isNotEmpty) formatPhone(address.phone),
    ].join(' · ');
    return Panel(
      title: 'Customer',
      children: [
        Text(
          [
            customer.name.isEmpty ? 'No name given' : customer.name,
            if (phone.isNotEmpty) phone,
          ].join('\n'),
          style: const TextStyle(fontWeight: FontWeight.w600, height: 1.4),
        ),
        if (customer.id == null)
          const Text(
            'This customer deleted their account, so their name, phone and address were removed.',
          )
        else ...[
          Text('Deliver to $deliverTo', style: const TextStyle(height: 1.4)),
          SelectableText(
            formatAddress(
              line1: address.line1,
              landmark: address.landmark,
              pincode: address.pincode,
            ),
            style: const TextStyle(height: 1.4),
          ),
          if (ContactButtons.hasAny(address)) ContactButtons(address),
        ],
      ],
    );
  }
}

/// What to pack, and what it costs.
class ItemsPanel extends StatelessWidget {
  const ItemsPanel(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final amounts = order.amounts;
    return Panel(
      title: 'Items (${unitCount(order)})',
      children: [
        for (final item in order.items) _Item(item),
        const Divider(height: 12),
        DetailRow('Items total', formatPaise(amounts.subtotal)),
        DetailRow(
          'Delivery fee',
          amounts.deliveryFee == 0 ? 'Free' : formatPaise(amounts.deliveryFee),
        ),
        if (amounts.expressFee > 0) DetailRow('Express delivery', formatPaise(amounts.expressFee)),
        DetailRow('Total', formatPaise(amounts.total), bold: true),
      ],
    );
  }
}

class _Item extends StatelessWidget {
  const _Item(this.item);
  final OrderItem item;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Row(
      spacing: 12,
      children: [
        Container(
          width: 52,
          height: 52,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: c.tile, borderRadius: BorderRadius.circular(12)),
          child: NetImage(item.image),
        ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(item.name, style: const TextStyle(fontWeight: FontWeight.w600)),
              Text(item.variantLabel, style: TextStyle(fontSize: 13, color: c.ink3)),
            ],
          ),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              '× ${item.qty}',
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
            Text(
              formatPaise(item.price * item.qty),
              style: TextStyle(fontSize: 13, color: c.ink3, fontFeatures: tabular),
            ),
          ],
        ),
      ],
    );
  }
}

/// Every step of the order, with when it happened.
class HistoryPanel extends StatelessWidget {
  const HistoryPanel(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final at = {for (final change in order.statusHistory) change.status: change.at};
    final cancelled = order.status == OrderStatus.cancelled;
    final current = orderSteps.indexOf(order.status);
    final steps = cancelled
        ? [...orderSteps.where(at.containsKey), OrderStatus.cancelled]
        : orderSteps;
    return Panel(
      title: 'Status',
      children: [
        for (final (index, step) in steps.indexed)
          _Step(step, at: at[step], reached: cancelled || index <= current),
      ],
    );
  }
}

class _Step extends StatelessWidget {
  const _Step(this.status, {required this.at, required this.reached});
  final OrderStatus status;
  final DateTime? at;
  final bool reached;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final cancel = status == OrderStatus.cancelled;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 10,
      children: [
        Icon(
          cancel
              ? Icons.cancel_rounded
              : reached
              ? Icons.check_circle_rounded
              : Icons.radio_button_unchecked_rounded,
          size: 22,
          color: cancel
              ? c.danger
              : reached
              ? c.primary
              : c.ink3,
        ),
        Expanded(
          child: Text(
            orderStatusLabel(status),
            style: TextStyle(
              fontWeight: reached ? FontWeight.w600 : FontWeight.w400,
              color: reached ? c.ink : c.ink3,
            ),
          ),
        ),
        if (at != null) Text(formatDateTime(at!), style: TextStyle(fontSize: 13, color: c.ink3)),
      ],
    );
  }
}
