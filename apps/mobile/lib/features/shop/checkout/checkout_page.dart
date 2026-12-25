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
import '../cart/cart_quoter.dart';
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
    create: CheckoutController.new,
    // Today's slots close as the day goes on.
    builder: (context, controller) => Polling(
      every: const Duration(minutes: 5),
      onTick: controller.refreshAll,
      child: Obx(() {
        final Widget body;
        var form = false;
        final waiting = <Resource<Object?>>[
          controller.addresses,
          controller.options,
          Shop.to.settings,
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
                  child: _Blocker(blocker: blocker, quote: current, place: controller.place),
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

String _blockerText(QuoteBlocker blocker, CartQuote quote, String place) =>
    blockerText(blocker, quote, place, elsewhere: 'Choose or add another address.');

class _Blocker extends StatelessWidget {
  const _Blocker({required this.blocker, required this.quote, required this.place});
  final QuoteBlocker blocker;
  final CartQuote quote;
  final String place;

  @override
  Widget build(BuildContext context) => Notice(
    tone: NoticeTone.warning,
    icon: Icons.warning_amber_rounded,
    message: _blockerText(blocker, quote, place),
    child: blocker == QuoteBlocker.itemsNeedAttention
        ? OutlinedButton(onPressed: () => Get.back<void>(), child: const Text('Review cart'))
        : null,
  );
}

/// The button, and above it the first reason why it can't be pressed: the notices are far below
/// the first step.
class _PlaceOrder extends StatelessWidget {
  const _PlaceOrder(this.controller);
  final CheckoutController controller;

  String? _reason() {
    if (controller.ready || controller.sending.value || !controller.quoter.settled) return null;
    if (controller.addresses.loading.value) return null;
    if (controller.address == null) return 'Add a delivery address to place your order.';
    if (controller.delivery.value == null) {
      return firstChoice(controller.options.data.value!) == null
          ? 'There are no delivery times left right now.'
          : 'Choose a delivery time.';
    }
    final quote = controller.quoter.current;
    final blocker = quote?.blockers.firstOrNull;
    if (blocker != null) return _blockerText(blocker, quote!, controller.place);
    return controller.quoter.problem.value?.message;
  }

  @override
  Widget build(BuildContext context) => Obx(() {
    final reason = _reason();
    final quote = controller.quoter.current;
    final total = quote?.canOrder ?? false ? quote!.total : null;
    final sending = controller.sending.value;
    return BottomAction(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 10,
        children: [
          if (controller.unconfirmed.value && !sending) const UnconfirmedNotice(),
          if (reason != null)
            Semantics(
              liveRegion: true,
              child: Text(reason, style: const TextStyle(fontWeight: FontWeight.w600)),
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
