import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/text/labels.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/info_row.dart';
import '../deliveries/order_parts.dart';
import '../deliveries/order_text.dart';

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
  const DetailRow(this.label, this.value, {super.key, this.bold = false, this.copy = false});
  final String label, value;
  final bool bold;

  /// Whether the value can be selected, to copy it into another app.
  final bool copy;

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
        child: copy
            ? SelectableText(value, textAlign: TextAlign.right, style: _style)
            : Text(value, textAlign: TextAlign.right, style: _style),
      ),
    ],
  );

  TextStyle get _style => TextStyle(
    fontSize: bold ? 16 : null,
    fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
    fontFeatures: tabular,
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
    return Panel(
      title: 'Deliver to',
      children: [
        if (customer.id == null)
          const Text(
            'This customer deleted their account, so their name, phone and address were removed.',
          )
        else ...[
          InfoRow(
            icon: Icons.location_on_rounded,
            title: formatAddress(
              line1: address.line1,
              landmark: address.landmark,
              pincode: address.pincode,
            ),
          ),
          if (customer.isBlocked)
            const InfoRow(icon: Icons.block_rounded, title: 'This customer is blocked'),
          InfoRow(
            icon: Icons.person_rounded,
            title: address.name,
            detail: address.phone.isEmpty ? null : formatPhone(address.phone),
          ),
          // Someone else than the person who gets it.
          if (customer.phone != address.phone)
            InfoRow(
              icon: Icons.shopping_bag_rounded,
              title:
                  'Ordered by ${customer.name.isEmpty ? 'a customer without a name' : customer.name}',
              detail: customer.phone.isEmpty ? null : formatPhone(customer.phone),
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
      title: plural(unitCount(order), 'item'),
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
        // How many comes first: it's what matters while packing.
        ConstrainedBox(
          constraints: const BoxConstraints(minWidth: 38),
          child: Text(
            '${item.qty} ×',
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
          ),
        ),
        Container(
          width: 44,
          height: 44,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: c.tile, borderRadius: BorderRadius.circular(10)),
          child: NetImage(item.image),
        ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(item.name, style: const TextStyle(fontWeight: FontWeight.w700)),
              Text(item.variantLabel, style: TextStyle(fontSize: 13, color: c.ink2)),
            ],
          ),
        ),
        Text(formatPaise(item.price * item.qty), style: const TextStyle(fontFeatures: tabular)),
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
    return Card(
      clipBehavior: Clip.antiAlias,
      child: ExpansionTile(
        shape: const Border(),
        title: Text('Times of each step', style: Theme.of(context).textTheme.titleMedium),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          for (final (index, step) in steps.indexed)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: _Step(step, at: at[step], reached: cancelled || index <= current),
            ),
        ],
      ),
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
