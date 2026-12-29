import 'dart:async';

import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../layout/shop_shell.dart';
import '../orders/polling.dart';
import 'order_sender.dart';

const _unknown =
    "We couldn't confirm your order. It may have gone through, so please check Your orders "
    'before trying again.';

void _openOrders() => Go.shop(tab: ShopTab.orders);

/// A message about an order. It stays longer than others: it's about money.
void showOrderMessage(String text, {String? action, VoidCallback? onAction}) =>
    messengerKey.currentState
      ?..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(text),
          duration: const Duration(seconds: 20),
          persist: false,
          action: action == null ? null : SnackBarAction(label: action, onPressed: onAction!),
        ),
      );

/// For a customer who has left checkout.
void showUnconfirmed() => showOrderMessage(_unknown, action: 'Your orders', onAction: _openOrders);

/// Asks what became of the order without an answer. If it went through, checkout goes on with it,
/// and any other page says so.
Future<void> askAboutLostOrder() async {
  final order = await OrderSender.to.ask();
  if (order == null) return;
  if (OrderSender.to.goOn case final goOn?) return goOn(order);
  showOrderMessage(
    'Your order went through',
    action: 'See order',
    onAction: () => Go.order(order.id),
  );
}

/// What became of an order whose answer got lost, such as when the connection dropped: for the
/// cart, checkout and Your orders ([onOrders]). It goes on asking while it's on screen, and shows
/// nothing when there is no such order.
class UnansweredOrderNotice extends StatefulWidget {
  const UnansweredOrderNotice({super.key, this.onOrders = false, this.padding = EdgeInsets.zero});
  final bool onOrders;

  /// Around the notice, only while there is one.
  final EdgeInsets padding;

  @override
  State<UnansweredOrderNotice> createState() => _UnansweredOrderNoticeState();
}

class _UnansweredOrderNoticeState extends State<UnansweredOrderNotice> {
  late final Worker _login;

  @override
  void initState() {
    super.initState();
    unawaited(askAboutLostOrder());
    _login = ever(shopApi.session.loggedIn, (_) => askAboutLostOrder());
  }

  @override
  void dispose() {
    _login.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Polling(
    every: const Duration(seconds: 15),
    active: () => OrderSender.to.lost != null,
    onTick: askAboutLostOrder,
    child: Obx(() {
      final lost = OrderSender.to.lost;
      if (lost == null) return const SizedBox.shrink();
      return Padding(
        padding: widget.padding,
        child: Semantics(liveRegion: true, child: _notice(lost)),
      );
    }),
  );

  Widget _notice(LostOrder lost) => switch (lost) {
    LostOrder.checking => const Notice(message: 'Checking whether your last order went through…'),
    LostOrder.notPlaced => const Notice(
      message: "Your last order doesn't seem to have been placed. You can place it now.",
    ),
    LostOrder.unknown when widget.onOrders => const Notice(
      tone: NoticeTone.warning,
      message: "We couldn't confirm your last order yet. If it went through, it will show here.",
    ),
    LostOrder.unknown => const Notice(
      tone: NoticeTone.warning,
      message: _unknown,
      child: OutlinedButton(onPressed: _openOrders, child: Text('Your orders')),
    ),
  };
}
