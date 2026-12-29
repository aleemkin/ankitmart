import 'package:ankitmart_api/ankitmart_api.dart' hide OrderPage;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/shop_bar.dart';
import '../../../core/widgets/stale_notice.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../checkout/unconfirmed.dart';
import 'login_invite.dart';
import 'order_card.dart';
import 'orders_controller.dart';
import 'polling.dart';

/// The Orders tab: every order of the customer, newest first.
class OrdersPage extends StatelessWidget {
  const OrdersPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: ShopBar(title: const Text('Your orders')),
    body: Scoped<OrdersController>(
      create: OrdersController.new,
      // An order may have been paid or cancelled on its own page, however that was opened, so coming
      // back loads the list again. Never on a timer: that would drop the older pages.
      builder: (context, controller) => Polling(
        every: const Duration(days: 1),
        active: () => false,
        onTick: controller.refreshNow,
        child: Obx(() {
          if (!shopApi.session.loggedIn.value) {
            return const LoginInvite(message: 'Log in to see your orders and follow them here.');
          }
          const above = EdgeInsets.fromLTRB(16, 0, 16, 12);
          final list = ResourceView<List<Order>>(
            resource: controller.orders.first,
            skeleton: const _Loading(),
            builder: (context, orders) => orders.isEmpty
                ? const EmptyState(
                    lottie: 'empty-box',
                    title: 'No orders yet',
                    message: 'Once you place an order, you can follow it here, from packing to your door.',
                    action: 'Start shopping',
                    onAction: Go.shop,
                  )
                : _List(controller, orders),
          );
          return Column(
            children: [
              const UnansweredOrderNotice(onOrders: true, padding: above),
              StaleNotice(controller.orders.first, padding: above),
              Expanded(child: list),
            ],
          );
        }),
      ),
    ),
  );
}

class _List extends StatelessWidget {
  const _List(this.controller, this.orders);
  final OrdersController controller;
  final List<Order> orders;

  @override
  Widget build(BuildContext context) => ListView.separated(
    physics: const AlwaysScrollableScrollPhysics(),
    padding: EdgeInsets.fromLTRB(16, 0, 16, 16 + MediaQuery.paddingOf(context).bottom),
    itemCount: orders.length + 1,
    separatorBuilder: (_, _) => const SizedBox(height: 8),
    itemBuilder: (context, index) => index < orders.length
        ? OrderCard(order: orders[index], onTap: () => Go.order(orders[index].id))
        // A new key for every answer, so reaching the end of the next page loads more again.
        : _MoreOrders(controller.orders, key: ObjectKey(orders)),
  );
}

/// The end of the list. Coming into view loads the next page.
class _MoreOrders extends StatefulWidget {
  const _MoreOrders(this.orders, {super.key});
  final PagedResource<Order> orders;

  @override
  State<_MoreOrders> createState() => _MoreOrdersState();
}

class _MoreOrdersState extends State<_MoreOrders> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) widget.orders.loadMore();
    });
  }

  @override
  Widget build(BuildContext context) => Obx(() {
    final PagedResource(:first, :hasMore, :loadingMore, :moreProblem) = widget.orders;
    final problem = moreProblem.value;
    if (!hasMore.value) return const SizedBox.shrink();
    if (loadingMore.value || first.loading.value) return const Skeleton(height: 74, radius: 18);
    if (problem == null) {
      return OutlinedButton(
        onPressed: widget.orders.loadMore,
        child: const Text('Show older orders'),
      );
    }
    return Notice(
      tone: NoticeTone.error,
      message: problem.message,
      child: OutlinedButton(onPressed: widget.orders.loadMore, child: const Text('Try again')),
    );
  });
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) => ListView.separated(
    physics: const NeverScrollableScrollPhysics(),
    padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
    itemCount: 6,
    separatorBuilder: (_, _) => const SizedBox(height: 8),
    itemBuilder: (_, _) => const Skeleton(height: 74, radius: 18),
  );
}
