import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../go.dart';
import 'deliveries_controller.dart';
import 'order_text.dart';

/// What waits for the admin besides today's deliveries: refunds, UPI payments of delivered orders,
/// and tomorrow's orders. A single order opens here, more of them on the website.
class TodoLines extends StatelessWidget {
  const TodoLines(this.controller, {super.key});
  final DeliveriesController controller;

  static bool any(DeliveriesController controller) =>
      _count(controller.refunds.data.value) > 0 ||
      _count(controller.unchecked.data.value) > 0 ||
      controller.tomorrow.value > 0;

  static int _count(List<AdminOrder>? orders) => orders?.length ?? 0;

  void _open(List<AdminOrder> orders, String website) =>
      orders.length == 1 ? Go.adminOrder(orders.single.id) : controller.website(website);

  @override
  Widget build(BuildContext context) => Obx(() {
    final refunds = controller.refunds.data.value ?? const [];
    final unchecked = controller.unchecked.data.value ?? const [];
    final tomorrow = controller.tomorrow.value;
    final lines = [
      if (refunds.isNotEmpty)
        _Line(
          Icons.currency_rupee_rounded,
          '${plural(refunds.length, 'refund')} to send',
          () => _open(refunds, '/admin/refunds'),
        ),
      if (unchecked.isNotEmpty)
        _Line(
          Icons.account_balance_outlined,
          '${plural(unchecked.length, 'UPI payment')} to check',
          () => _open(unchecked, '/admin/unsettled'),
        ),
      if (tomorrow > 0)
        _Line(
          Icons.event_rounded,
          '${plural(tomorrow, 'order')} for tomorrow',
          () => controller.website('/admin/orders?date=${dayAfter(controller.day.value)}'),
        ),
    ];
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          for (final (index, line) in lines.indexed) ...[if (index > 0) const Divider(), line],
        ],
      ),
    );
  });
}

class _Line extends StatelessWidget {
  const _Line(this.icon, this.text, this.onTap);
  final IconData icon;
  final String text;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
          child: Row(
            spacing: 10,
            children: [
              Icon(icon, size: 20, color: c.primary),
              Expanded(
                child: Text(text, style: const TextStyle(fontWeight: FontWeight.w600)),
              ),
              Icon(Icons.chevron_right_rounded, size: 22, color: c.ink3),
            ],
          ),
        ),
      ),
    );
  }
}
