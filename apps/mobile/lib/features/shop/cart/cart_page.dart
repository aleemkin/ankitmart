import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/state/cart.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/bottom_action.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/shop_bar.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../checkout/unconfirmed.dart';
import 'bill.dart';
import 'cart_controller.dart';
import 'cart_quoter.dart';
import 'cart_row.dart';

/// The cart: what's in it, what can't be ordered and how to fix that, and what it costs.
class CartPage extends StatelessWidget {
  const CartPage({super.key});

  @override
  Widget build(BuildContext context) => Scoped<CartController>(
    create: CartController.new,
    builder: (context, controller) => Obx(() {
      final empty = Cart.to.items.isEmpty;
      return Scaffold(
        appBar: ShopBar(title: Text(empty ? 'Cart' : 'Cart (${plural(Cart.to.count, 'item')})')),
        body: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const UnansweredOrderNotice(padding: EdgeInsets.fromLTRB(16, 0, 16, 12)),
            Expanded(
              child: empty
                  ? EmptyState(
                      lottie: 'empty-cart',
                      title: 'Your cart is empty',
                      message: "Add groceries and daily needs, and we'll bring them to your door.",
                      action: 'Start shopping',
                      onAction: Go.shop,
                    )
                  : _Lines(controller),
            ),
          ],
        ),
        bottomNavigationBar: empty ? null : _CheckoutBar(controller),
      );
    }),
  );
}

class _Lines extends StatelessWidget {
  const _Lines(this.controller);
  final CartController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final quoter = controller.quoter;
    final area = DeliveryLocation.to.area.value;
    final quote = quoter.latest.value;
    final current = quoter.current;
    final problem = quoter.problem.value;
    final items = Cart.to.items;
    return RefreshIndicator(
      onRefresh: quoter.load,
      // Not a lazy list: "Show" has to find a line that is off screen.
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _DeliverTo(area),
            const SizedBox(height: 12),
            if (area != null && current != null)
              for (final blocker in current.blockers)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Notice(
                    tone: NoticeTone.warning,
                    icon: Icons.warning_amber_rounded,
                    message: blockerText(blocker, current, area.pincode),
                  ),
                ),
            if (problem != null && !quoter.loading.value)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: QuoteProblem(problem: problem, onRetry: quoter.load),
              ),
            Material(
              color: context.colors.card,
              clipBehavior: Clip.antiAlias,
              borderRadius: BorderRadius.circular(22),
              child: Column(
                children: [
                  for (final (index, item) in items.indexed) ...[
                    if (index > 0) const Divider(),
                    CartRow(
                      key: controller.rowKey(item.variantId),
                      item: item,
                      line: quote?.lines.firstWhereOrNull((l) => l.variantId == item.variantId),
                      pincode: area?.pincode ?? '',
                    ),
                  ],
                ],
              ),
            ),
            if (area != null) ...[
              const SizedBox(height: 12),
              BillCard(quote: quote, updating: current == null),
            ],
          ],
        ),
      ),
    );
  });
}

/// The prices couldn't be checked, so nothing can be ordered until they are.
class QuoteProblem extends StatelessWidget {
  const QuoteProblem({super.key, required this.problem, required this.onRetry});
  final ApiProblem problem;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Notice(
    tone: NoticeTone.error,
    icon: Icons.cloud_off_rounded,
    message: problem.message,
    child: OutlinedButton(onPressed: onRetry, child: const Text('Try again')),
  );
}

/// Where the prices and stock are for, and the way to change it.
class _DeliverTo extends StatelessWidget {
  const _DeliverTo(this.area);
  final DeliveryArea? area;

  @override
  Widget build(BuildContext context) {
    final area = this.area;
    if (area == null) {
      return Notice(
        icon: Icons.location_on_outlined,
        message: 'Set your pincode to see prices and stock for your area.',
        child: FilledButton(onPressed: Go.location, child: const Text('Set pincode')),
      );
    }
    final c = context.colors;
    final place = [area.area, area.pincode].where((part) => part.isNotEmpty).join(', ');
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 2, 4, 2),
      decoration: BoxDecoration(color: c.soft, borderRadius: BorderRadius.circular(16)),
      child: Row(
        children: [
          Icon(Icons.location_on_rounded, color: c.primary, size: 22),
          const SizedBox(width: 8),
          Expanded(
            child: Text.rich(
              TextSpan(
                text: 'Delivering to ',
                style: TextStyle(color: c.ink2),
                children: [
                  TextSpan(
                    text: place,
                    style: TextStyle(color: c.ink, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ),
          ),
          TextButton(onPressed: Go.location, child: const Text('Change')),
        ],
      ),
    );
  }
}

class _CheckoutBar extends StatelessWidget {
  const _CheckoutBar(this.controller);
  final CartController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final quote = controller.quoter.current;
    final loggedIn = shopApi.session.loggedIn.value;
    final reason = controller.reason;
    return BottomAction(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (reason != null) _reason(reason),
          Row(
            spacing: 16,
            children: [
              Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Total', style: Theme.of(context).textTheme.bodySmall),
                  Text(
                    quote == null
                        ? '…'
                        : quote.nothingToOrder
                        ? '–'
                        : formatPaise(quote.total),
                    style: const TextStyle(
                      fontSize: 19,
                      fontWeight: FontWeight.w800,
                      fontFeatures: tabular,
                    ),
                  ),
                ],
              ),
              Expanded(
                child: FilledButton(
                  onPressed: controller.canCheckout ? controller.checkout : null,
                  child: Text(
                    loggedIn ? 'Checkout' : 'Log in to checkout',
                    textAlign: TextAlign.center,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  });

  Widget _reason(String reason) => Padding(
    padding: const EdgeInsets.only(bottom: 6),
    child: Row(
      children: [
        Expanded(
          child: Semantics(
            liveRegion: true,
            child: Text(reason, style: const TextStyle(fontWeight: FontWeight.w600)),
          ),
        ),
        if (controller.problems.isNotEmpty)
          TextButton(onPressed: controller.showProblem, child: const Text('Show')),
      ],
    ),
  );
}
