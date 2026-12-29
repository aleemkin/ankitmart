import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../../core/text/format.dart';
import '../../../../core/widgets/common.dart';
import '../../../../core/widgets/states.dart';

/// Where a UPI payment or its refund stands, and what the customer can do about it.
class PaymentNotice extends StatelessWidget {
  const PaymentNotice(this.order, {super.key});
  final Order order;

  /// These payment notices have their own call button, right where they ask to call.
  static bool asksToCall(Order order) {
    final payment = order.payment;
    return payment.status == PaymentStatus.rejected || _maybePaidTwice(payment);
  }

  /// Paid at the door after a UTR was sent. The shop can't check that UTR any more, so only the
  /// customer knows.
  static bool _maybePaidTwice(OrderPayment payment) =>
      payment.status == PaymentStatus.collected && payment.utr != null;

  @override
  Widget build(BuildContext context) {
    final OrderPayment(:status, :method, :utr, :refund) = order.payment;
    final total = formatPaise(order.amounts.total);
    if (refund != null && refund.status == RefundStatus.done) {
      final details = [
        if (refund.doneAt case final doneAt?) formatDateTime(doneAt),
        if (refund.note case final note? when note.isNotEmpty) note,
      ];
      return Notice(
        tone: NoticeTone.success,
        title: 'Your refund of $total was sent',
        message: details.isEmpty ? null : details.join(' · '),
      );
    }
    if (refund != null) {
      return status == PaymentStatus.verified
          ? Notice(
              icon: Icons.replay_rounded,
              title: "We'll send your refund",
              message:
                  "The shop will send $total back to you by UPI. You'll see it here once it's "
                  'sent.',
            )
          : Notice(
              icon: Icons.schedule_rounded,
              title: "We're checking your payment",
              message: "Once we find it, we'll send $total back to you by UPI.",
            );
    }
    if (method != PaymentMethod.upi) return const SizedBox.shrink();
    return switch (status) {
      PaymentStatus.collected when utr != null => Notice(
        message:
            'You paid the shop for this order '
            '${order.payment.collectedVia == CollectedVia.upi ? 'with another UPI payment' : 'in cash'}. '
            'You had also sent us the UTR number $utr. If '
            'that payment left your account too, please call the shop to get it back.',
        child: const CallShopButton(),
      ),
      PaymentStatus.submitted => Notice(
        icon: Icons.schedule_rounded,
        title: "We're checking your payment",
        message:
            "We got your UTR number $utr. There's nothing more to do"
            '${order.status == OrderStatus.delivered ? '.' : ': your order goes ahead in the meantime.'}',
      ),
      PaymentStatus.verified => const Notice(
        tone: NoticeTone.success,
        title: 'Payment received',
        message: 'Thank you!',
      ),
      PaymentStatus.rejected => Notice(
        tone: NoticeTone.error,
        title: "We couldn't find your payment",
        message: 'No payment with the UTR number $utr reached us. ${_advice(order.status)}',
        child: const CallShopButton(),
      ),
      _ => const SizedBox.shrink(),
    };
  }

  static String _advice(OrderStatus status) => switch (status) {
    OrderStatus.delivered => 'Please call the shop.',
    OrderStatus.cancelled => "There's nothing to refund. If you did pay, please call the shop.",
    _ => 'Please call the shop, or pay when your order is delivered.',
  };
}
