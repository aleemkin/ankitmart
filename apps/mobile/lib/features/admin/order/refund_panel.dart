import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/widgets/feedback.dart';
import '../deliveries/order_text.dart';
import 'action_sheet.dart';
import 'confirm_sheet.dart';
import 'order_actions.dart';
import 'order_details.dart';

/// A cancelled order whose UPI payment the admin sends back by hand.
class RefundPanel extends StatelessWidget {
  const RefundPanel(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final refund = order.payment.refund;
    if (refund == null) return const SizedBox.shrink();
    final total = formatPaise(order.amounts.total);
    final gone = order.customer.id == null;
    final unchecked = order.payment.status == PaymentStatus.submitted;
    if (refund.status == RefundStatus.done) {
      final at = refund.doneAt;
      final note = refund.note ?? '';
      return Panel(
        title: 'Refund',
        children: [
          Text(
            'Sent${at == null ? '' : ' ${formatDateTime(at)}'}${note.isEmpty ? '' : ' · $note'}',
          ),
        ],
      );
    }
    return Panel(
      title: 'Refund',
      children: [
        Text(
          unchecked
              ? 'Check the payment above first. If the money reached you, send $total back to the '
                    "customer by UPI, then tap Mark refund sent. If it didn't, tap Not received: "
                    'no refund is due.'
              : 'Send $total back to the customer by UPI, then tap Mark refund sent.',
          style: const TextStyle(height: 1.4),
        ),
        Text(gone ? refundToDeleted : refundTo, style: Theme.of(context).textTheme.bodySmall),
        FilledButton(
          onPressed: () => showActionSheet(
            context,
            ConfirmSheet(
              title: 'Refund $total sent?',
              message:
                  "${unchecked ? "You haven't checked that this payment reached you. " : ''}"
                  "${gone ? '' : "The customer sees this note, such as the refund's UTR. "}"
                  "You can't undo this.",
              confirm: 'Yes, refund sent',
              field: 'Note (optional)',
              hint: 'Refund UTR 123456789012',
              help: staysWithOrder,
              onConfirm: (note) async {
                await OrderActions.refundSent(order.id, note.isEmpty ? null : note);
                showMessage('Refund marked as sent');
              },
            ),
          ),
          child: const Text('Mark refund sent'),
        ),
      ],
    );
  }
}
