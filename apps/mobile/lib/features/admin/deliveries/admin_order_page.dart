import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api.dart';
import '../../../core/format.dart';
import '../../../core/resource.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/states.dart';
import '../tracking/sharing_panel.dart';
import '../../../core/watches.dart';
import 'keeps_fresh.dart';
import 'next_step_button.dart';
import 'order_actions.dart';
import 'order_details.dart';
import 'order_parts.dart';
import 'order_text.dart';
import 'payment_panel.dart';

class _OrderController extends GetxController with Watches, KeepsFresh {
  _OrderController(this.id);
  final String id;

  late final order = Resource<AdminOrder>(
    () => call(() => adminApi.adminOrders.adminOrdersIdGet(id: id)),
  );

  @override
  void onInit() {
    super.onInit();
    watch(
      ever(OrderActions.changed, (changed) {
        if (changed?.id == id) order.set(changed!);
      }),
    );
    watch(ever(OrderActions.refused, (_) => refreshNow()));
    refreshNow();
  }

  @override
  void refreshNow() => unawaited(order.load());
}

/// Everything about one order, and everything the admin can do with it.
class AdminOrderPage extends StatelessWidget {
  const AdminOrderPage({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => Scoped<_OrderController>(
    create: () => _OrderController(id),
    builder: (context, controller) => Scaffold(
      appBar: AppBar(title: Obx(() => Text(controller.order.data.value?.orderNo ?? 'Order'))),
      body: SafeArea(
        child: Column(
          children: [
            const SharingPanel(onlyWhileActive: true),
            Expanded(
              child: ResourceView<AdminOrder>(
                resource: controller.order,
                builder: (context, order) => _Order(order),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class _Order extends StatelessWidget {
  const _Order(this.order);
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final cancelled = order.status == OrderStatus.cancelled;
    final byCustomer = order.statusHistory.any(
      (change) =>
          change.status == OrderStatus.cancelled && change.by == StatusChangeByEnum.customer,
    );
    final reason = order.cancelReason ?? '';
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
      children: [
        Row(
          spacing: 8,
          children: [
            Expanded(child: DueLine(order)),
            Expanded(
              child: Align(alignment: Alignment.centerRight, child: StatusChip(order.status)),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          'Placed ${formatDateTime(order.createdAt)}',
          style: TextStyle(fontSize: 13, color: context.colors.ink3),
        ),
        const SizedBox(height: 14),
        if (cancelled) ...[
          Notice(
            tone: NoticeTone.error,
            icon: Icons.cancel_outlined,
            message:
                'Cancelled by ${byCustomer ? 'the customer' : 'you'}'
                '${reason.isEmpty ? '' : ': $reason'}',
          ),
          const SizedBox(height: 12),
        ],
        if (isOpen(order.status)) ...[NextStepButton(order: order), const SizedBox(height: 12)],
        PaymentPanel(order),
        const SizedBox(height: 12),
        if (order.payment.refund != null) ...[RefundPanel(order), const SizedBox(height: 12)],
        CustomerPanel(order),
        const SizedBox(height: 12),
        ItemsPanel(order),
        const SizedBox(height: 12),
        HistoryPanel(order),
        // Far from the button for the next step, so that it isn't tapped by mistake.
        if (isOpen(order.status)) ...[const SizedBox(height: 20), CancelButton(order)],
      ],
    );
  }
}
