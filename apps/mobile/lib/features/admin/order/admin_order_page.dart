import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/watches.dart';
import '../../../core/widgets/bottom_action.dart';
import '../../../core/widgets/order_progress.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/stale_notice.dart';
import '../../../core/widgets/states.dart';
import '../deliveries/keeps_fresh.dart';
import '../deliveries/order_text.dart';
import '../tracking/sharing_panel.dart';
import 'cancel_button.dart';
import 'next_step_button.dart';
import 'order_actions.dart';
import 'order_details.dart';
import 'payment_panel.dart';
import 'refund_panel.dart';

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
            StaleNotice(controller.order),
            Expanded(
              child: ResourceView<AdminOrder>(
                resource: controller.order,
                builder: (context, order) => _Order(order),
              ),
            ),
          ],
        ),
      ),
      // Always in reach, however long the order is.
      bottomNavigationBar: Obx(
        () => switch (controller.order.data.value) {
          final order? when isOpen(order.status) => BottomAction(
            child: NextStepButton(order: order),
          ),
          _ => const SizedBox.shrink(),
        },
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
    final money = toCheck(order) || order.payment.refund != null;
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      children: [
        OrderHero(
          status: order.status,
          detail: cancelled
              ? 'Cancelled by ${byCustomer ? 'the customer' : 'you'}'
                    '${reason.isEmpty ? '' : ': $reason'}'
              : dueText(order),
        ),
        const SizedBox(height: 12),
        // Where to go comes first, unless there's money to look into.
        if (!money) ...[CustomerPanel(order), const SizedBox(height: 12)],
        PaymentPanel(order),
        const SizedBox(height: 12),
        if (order.payment.refund != null) ...[RefundPanel(order), const SizedBox(height: 12)],
        if (money) ...[CustomerPanel(order), const SizedBox(height: 12)],
        ItemsPanel(order),
        const SizedBox(height: 12),
        HistoryPanel(order),
        // Far from the button for the next step, so that it isn't tapped by mistake.
        if (isOpen(order.status)) ...[const SizedBox(height: 20), CancelButton(order)],
      ],
    );
  }
}
