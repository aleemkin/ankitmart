import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/cart.dart';
import '../../../core/state/shop.dart';
import '../../../core/widgets/bottom_action.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/shop_bar.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../cart/bill.dart';
import '../cart/cart_page.dart';
import '../orders/login_invite.dart';
import '../orders/polling.dart';
import 'address_picker.dart';
import 'checkout_controller.dart';
import 'choice_card.dart';
import 'delivery_picker.dart';
import 'offers.dart';
import 'payment_picker.dart';
import 'unconfirmed.dart';

/// Checkout: where to, when, how to pay, and Place order with the total.
class CheckoutPage extends StatelessWidget {
  const CheckoutPage({super.key});

  @override
  Widget build(BuildContext context) => Scoped<CheckoutController>(
    create: () => CheckoutController(onScreen: () => ModalRoute.of(context)?.isCurrent ?? true),
    // Today's slots close as the day goes on.
    builder: (context, controller) => Polling(
      every: const Duration(minutes: 5),
      onTick: controller.tick,
      child: Obx(() {
        final Widget body;
        var form = false;
        final waiting = <Resource<Object?>>[
          controller.addresses,
          controller.options,
          Shop.to.settings,
          Shop.to.me,
        ].firstWhereOrNull((resource) => resource.data.value == null);
        if (!shopApi.session.loggedIn.value) {
          body = const LoginInvite(message: 'Log in to place your order. Your cart is saved.');
        } else if (Cart.to.items.isEmpty && !controller.sending.value) {
          body = const EmptyState(
            lottie: 'empty-cart',
            title: 'Your cart is empty',
            message: "Add groceries and daily needs, and we'll bring them to your door.",
            action: 'Start shopping',
            onAction: Go.shop,
          );
        } else if (waiting != null) {
          body = ResourceView<Object?>(
            resource: waiting,
            refresh: false,
            skeleton: const _Loading(),
            builder: (_, _) => const SizedBox.shrink(),
          );
        } else {
          form = true;
          body = _Form(controller);
        }
        return Scaffold(
          appBar: ShopBar(title: const Text('Checkout')),
          body: body,
          bottomNavigationBar: form ? _PlaceOrder(controller) : null,
        );
      }),
    ),
  );
}

class _Form extends StatelessWidget {
  const _Form(this.controller);
  final CheckoutController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final quoter = controller.quoter;
    final current = quoter.current;
    final problem = quoter.problem.value;
    // What is being ordered can't be changed while it's on its way.
    return AbsorbPointer(
      absorbing: controller.sending.value,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            CheckoutStep(number: 1, title: 'Deliver to', child: AddressPicker(controller)),
            const SizedBox(height: 24),
            CheckoutStep(number: 2, title: 'Delivery time', child: DeliveryPicker(controller)),
            const SizedBox(height: 24),
            CheckoutStep(number: 3, title: 'Payment', child: PaymentPicker(controller)),
            const SizedBox(height: 24),
            if (current != null)
              for (final blocker in current.blockers)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: _Blocker(blocker, controller.blockerOf(blocker, current)),
                ),
            if (problem != null && !quoter.loading.value)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: QuoteProblem(problem: problem, onRetry: quoter.load),
              ),
            BillCard(quote: quoter.latest.value, updating: current == null),
          ],
        ),
      ),
    );
  });
}

class _Blocker extends StatelessWidget {
  const _Blocker(this.blocker, this.text);
  final QuoteBlocker blocker;
  final String text;

  @override
  Widget build(BuildContext context) => Notice(
    tone: NoticeTone.warning,
    icon: Icons.warning_amber_rounded,
    message: text,
    child: blocker == QuoteBlocker.itemsNeedAttention
        ? OutlinedButton(onPressed: () => Get.back<void>(), child: const Text('Review cart'))
        : null,
  );
}

/// The button, and above it what the customer has to know before pressing it.
class _PlaceOrder extends StatelessWidget {
  const _PlaceOrder(this.controller);
  final CheckoutController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final reason = controller.reason;
    final refused = controller.refused.value;
    final quote = controller.quoter.current;
    final total = quote?.canOrder ?? false ? quote!.total : null;
    final sending = controller.sending.value;
    return BottomAction(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const UnansweredOrderNotice(padding: EdgeInsets.only(bottom: 10)),
          if (refused != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Semantics(
                liveRegion: true,
                child: Notice(
                  tone: NoticeTone.error,
                  icon: Icons.error_outline_rounded,
                  message: refused,
                ),
              ),
            ),
          if (reason != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Semantics(
                liveRegion: true,
                child: Text(reason, style: const TextStyle(fontWeight: FontWeight.w600)),
              ),
            ),
          BusyButton(
            label: sending ? 'Placing your order…' : placeLabel(controller.payment.value, total),
            // Stays set while sending, so the button keeps its spinner.
            onPressed: controller.ready || sending ? controller.placeOrder : null,
          ),
        ],
      ),
    );
  });
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) => const SingleChildScrollView(
    padding: EdgeInsets.fromLTRB(16, 0, 16, 16),
    child: Column(
      spacing: 16,
      children: [
        Skeleton(height: 110, radius: 16),
        Skeleton(height: 150, radius: 16),
        Skeleton(height: 150, radius: 16),
      ],
    ),
  );
}
