import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/text/format.dart';
import '../../../core/text/labels.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/ask_sheet.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import '../deliveries/order_text.dart';
import 'action_sheet.dart';
import 'order_actions.dart';

/// Marking delivered asks how the money was collected, unless the customer sent a UTR. A UTR that
/// isn't checked yet stays to be checked, or the money can be collected now instead.
class DeliverSheet extends StatelessWidget {
  const DeliverSheet({super.key, required this.order});
  final AdminOrder order;

  Future<void> _deliver(CollectedVia? via) async {
    final payment = (await OrderActions.deliver(order.id, via)).payment;
    final no = order.orderNo;
    if (payment.status == PaymentStatus.submitted) {
      showMessage('$no delivered. Its UPI payment still has to be checked.');
    } else if (payment.status == PaymentStatus.collected &&
        payment.utr != null &&
        order.payment.utr == null) {
      // The customer sent it while this sheet was open. Too important for a passing message.
      _paidTwice(no, payment.utr!);
    } else {
      showMessage('$no delivered');
    }
  }

  static void _paidTwice(String no, String utr) => openSheet<void>(
    AskSheet(
      icon: Icons.currency_exchange_rounded,
      title: '$no delivered',
      message:
          'The customer had also sent UTR $utr. Check your bank app, and send the money back if '
          'they paid twice.',
      children: [FilledButton(onPressed: Get.back<void>, child: const Text('OK'))],
    ),
    closable: false,
  );

  @override
  Widget build(BuildContext context) {
    final total = formatPaise(order.amounts.total);
    final verified = order.payment.status == PaymentStatus.verified;
    final unchecked = order.payment.status == PaymentStatus.submitted;
    return ActionSheet(
      icon: Icons.home_rounded,
      title: 'Deliver ${order.orderNo}',
      message: verified
          ? 'Paid by UPI. Confirm the order was handed over.'
          : unchecked
          ? "You haven't checked the UPI payment of $total yet (UTR ${order.payment.utr ?? ''}). "
                'You can still check it after delivering, '
                // Done keeps the others only until the app is closed.
                '${isDueToday(order) ? 'under Done' : 'on the website, under Orders'}.'
          : "How was $total collected? Tapping one marks the order delivered. You can't undo this.",
      builder: (context, busy, run) => [
        if (verified || unchecked)
          BusyButton(label: 'Mark delivered', onPressed: () => run(() => _deliver(null))),
        if (unchecked)
          Text(
            "Or, if the UPI payment didn't reach you and you collected the money at the door (you "
            "can't check the UPI payment after this):",
            style: TextStyle(color: context.colors.ink2, height: 1.4),
          ),
        if (!verified) CollectButtons(onChoose: busy ? null : (via) => run(() => _deliver(via))),
        KeepButton('Go back', enabled: !busy),
      ],
    );
  }
}

/// How the money was collected from the customer: cash, or UPI scanned at the door.
class CollectButtons extends StatelessWidget {
  const CollectButtons({super.key, required this.onChoose});
  final void Function(CollectedVia via)? onChoose;

  @override
  Widget build(BuildContext context) => IntrinsicHeight(
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        for (final (via, icon) in const [
          (CollectedVia.cash, Icons.payments_outlined),
          (CollectedVia.upi, Icons.qr_code_scanner_rounded),
        ])
          Expanded(
            child: OutlinedButton(
              style: OutlinedButton.styleFrom(padding: const EdgeInsets.all(12)),
              onPressed: onChoose == null ? null : () => onChoose!(via),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                spacing: 4,
                children: [
                  Icon(icon),
                  Text(collectedViaLabel(via), textAlign: TextAlign.center),
                ],
              ),
            ),
          ),
      ],
    ),
  );
}
