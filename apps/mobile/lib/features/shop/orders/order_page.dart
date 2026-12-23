import 'package:ankitmart_api/ankitmart_api.dart' hide OrderPage;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api.dart';
import '../../../core/format.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../cart/panel.dart';
import '../layout/shop_shell.dart';
import 'cancel_order.dart';
import 'login_invite.dart';
import 'order_controller.dart';
import 'order_details.dart';
import 'order_timeline.dart';
import 'payment_notice.dart';
import 'polling.dart';
import 'status_badge.dart';
import 'tracking_card.dart';
import 'upi_payment.dart';

/// One order: where it is, paying for it, what's in it, and cancelling it.
class OrderPage extends StatelessWidget {
  const OrderPage({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => Scoped<OrderController>(
    create: () => OrderController(id),
    builder: (context, controller) => Polling(
      every: const Duration(seconds: 30),
      active: () => controller.waiting,
      onTick: controller.load,
      child: Scaffold(
        appBar: AppBar(
          title: Obx(() {
            final orderNo = controller.order.data.value?.orderNo;
            return Text(orderNo == null ? 'Your order' : 'Order $orderNo');
          }),
        ),
        body: Obx(() {
          if (!shopApi.session.loggedIn.value) {
            return const LoginInvite(message: 'Log in to see this order.');
          }
          // 400: the link was cut short, so its id isn't one.
          if (const [400, 404].contains(controller.order.problem.value?.status)) {
            return EmptyState(
              lottie: 'empty-box',
              title: 'Order not found',
              message: 'It may belong to another account, or the link is incomplete.',
              action: 'Your orders',
              onAction: () => Go.shop(tab: ShopTab.orders),
            );
          }
          return ResourceView<Order>(
            resource: controller.order,
            skeleton: const _Loading(),
            builder: (context, order) => _Details(controller, order),
          );
        }),
      ),
    ),
  );
}

class _Details extends StatelessWidget {
  const _Details(this.controller, this.order);
  final OrderController controller;
  final Order order;

  @override
  Widget build(BuildContext context) {
    final link = order.upiLink;
    // Not a lazy list: what was typed in the UTR form must survive scrolling. The keys keep it
    // when a notice above it comes or goes.
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: SafeArea(
        top: false,
        minimum: const EdgeInsets.fromLTRB(16, 4, 16, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 14,
          children: [
            Wrap(
              spacing: 10,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                StatusBadge(order.status),
                Text(
                  'Placed ${formatDateTime(order.createdAt)}',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
            if (OrderController.justPlaced == order.id && order.status == OrderStatus.placed)
              Notice(
                tone: NoticeTone.success,
                icon: Icons.celebration_outlined,
                title: 'Your order is placed.',
                message: link == null
                    ? "We'll keep you posted here."
                    : 'Please pay below, or the shop may cancel it.',
              ),
            if (order.status == OrderStatus.cancelled) _Cancelled(order),
            if (order.status == OrderStatus.outForDelivery)
              TrackingCard(key: const ValueKey('tracking'), id: order.id, onEnded: controller.load),
            if (link != null)
              UpiPayment(
                key: const ValueKey('upi'),
                controller: controller,
                order: order,
                link: link,
              ),
            if (order.payment.method == PaymentMethod.upi && link == null) PaymentNotice(order),
            Panel(title: 'Status', child: OrderTimeline(order)),
            OrderItems(order.items),
            OrderDeliveryPanel(order),
            OrderBill(order),
            if (!PaymentNotice.asksToCall(order)) const CallShopButton(),
            if (order.canCancel)
              CancelOrder(controller: controller, order: order)
            else if (isOpen(order.status))
              Text(
                "Your order is packed, so it can't be cancelled here. Please call the shop if "
                "there's a problem.",
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
        ),
      ),
    );
  }
}

class _Cancelled extends StatelessWidget {
  const _Cancelled(this.order);
  final Order order;

  @override
  Widget build(BuildContext context) {
    final by = order.statusHistory
        .firstWhereOrNull((change) => change.status == OrderStatus.cancelled)
        ?.by;
    final who = by == StatusChangeByEnum.customer ? 'You' : 'The shop';
    final reason = order.cancelReason ?? '';
    return Notice(
      tone: NoticeTone.error,
      icon: Icons.cancel_outlined,
      message: '$who cancelled this order${reason.isEmpty ? '.' : ': $reason'}',
    );
  }
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) => const SingleChildScrollView(
    physics: NeverScrollableScrollPhysics(),
    padding: EdgeInsets.all(16),
    child: Column(
      spacing: 14,
      children: [
        Skeleton(height: 210, radius: 18),
        Skeleton(height: 160, radius: 18),
        Skeleton(height: 120, radius: 18),
      ],
    ),
  );
}
