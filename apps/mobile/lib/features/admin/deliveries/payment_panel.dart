import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/format.dart';
import '../../../core/labels.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import 'action_sheet.dart';
import 'confirm_sheet.dart';
import 'deliver_sheet.dart';
import 'order_actions.dart';
import 'order_details.dart';
import 'order_text.dart';

/// How the order is paid, and checking a UPI payment against the bank account.
class PaymentPanel extends StatelessWidget {
  const PaymentPanel(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final payment = order.payment;
    final hint = collectHint(order);
    final toRecord =
        payment.status == PaymentStatus.rejected && order.status == OrderStatus.delivered;
    return Panel(
      title: 'Payment',
      children: [
        DetailRow('Method', paymentMethodLabel(payment.method)),
        DetailRow(
          'Status',
          toCheck(order) ? 'Waiting for you to check' : paymentStatusText(order.status, payment),
        ),
        if (payment.utr != null) DetailRow('UTR', payment.utr!),
        if (hint != null) Text(hint, style: const TextStyle(height: 1.4)),
        if (toCheck(order)) _Check(order),
        if (toRecord) _Collect(order),
      ],
    );
  }
}

class _Check extends StatelessWidget {
  const _Check(this.order);
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final total = formatPaise(order.amounts.total);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        Text(
          'Check your bank or UPI app for $total with UTR ${order.payment.utr ?? ''}.',
          style: const TextStyle(height: 1.4),
        ),
        FilledButton(
          onPressed: () => showActionSheet(
            context,
            ConfirmSheet(
              title: 'Did $total reach you?',
              message:
                  'Check your bank or UPI app first. The customer is told the payment was '
                  "received. You can't undo this.",
              confirm: 'Yes, money received',
              onConfirm: (_) async {
                await OrderActions.verifyPayment(order.id);
                showMessage('Payment marked as received');
              },
            ),
          ),
          child: const Text('Money received'),
        ),
        OutlinedButton(
          onPressed: () => showActionSheet(
            context,
            ConfirmSheet(
              title: 'Payment not found?',
              message:
                  "The customer is told we couldn't find it. They can't send another UTR: "
                  "${_afterRejecting(order.status)} You can't undo this.",
              confirm: 'Mark not received',
              danger: true,
              onConfirm: (_) async {
                await OrderActions.rejectPayment(order.id);
                showMessage('Payment marked as not received');
              },
            ),
          ),
          child: const Text('Not received'),
        ),
      ],
    );
  }

  static String _afterRejecting(OrderStatus status) => switch (status) {
    OrderStatus.cancelled => 'no refund will be due.',
    OrderStatus.delivered => 'collect the money and record it here.',
    _ => 'collect the money on delivery, or cancel the order.',
  };
}

/// Money for a delivered order whose UTR was rejected.
class _Collect extends StatefulWidget {
  const _Collect(this.order);
  final AdminOrder order;

  @override
  State<_Collect> createState() => _CollectState();
}

class _CollectState extends State<_Collect> {
  bool _busy = false;

  Future<void> _record(CollectedVia via) async {
    setState(() => _busy = true);
    try {
      await OrderActions.collect(widget.order.id, via);
      showMessage('Payment recorded');
    } catch (error) {
      showProblem(error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 10,
    children: [
      Text(
        "The payment wasn't found. Once the customer has paid you "
        "${formatPaise(widget.order.amounts.total)}, tap how they paid. It's recorded at once and "
        "can't be changed.",
        style: const TextStyle(height: 1.4),
      ),
      CollectButtons(onChoose: _busy ? null : _record),
    ],
  );
}

/// A cancelled order whose UPI payment the admin sends back by hand.
class RefundPanel extends StatelessWidget {
  const RefundPanel(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final refund = order.payment.refund;
    if (refund == null) return const SizedBox.shrink();
    final total = formatPaise(order.amounts.total);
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
        Text(refundTo, style: Theme.of(context).textTheme.bodySmall),
        FilledButton(
          onPressed: () => showActionSheet(
            context,
            ConfirmSheet(
              title: 'Refund $total sent?',
              message:
                  "${unchecked ? "You haven't checked that this payment reached you. " : ''}"
                  "The customer sees this note, such as the refund's UTR.",
              confirm: 'Yes, refund sent',
              field: 'Note (optional)',
              hint: 'Refund UTR 123456789012',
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

/// Cancelling needs a reason, which the customer sees. Stock goes back at once.
class CancelButton extends StatelessWidget {
  const CancelButton(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final payment = order.payment;
    final money = switch (payment.status) {
      PaymentStatus.submitted ||
      PaymentStatus.verified => ' The UPI payment will show under Refunds on the website.',
      PaymentStatus.pending when payment.method == PaymentMethod.upi =>
        " The customer hasn't sent a UTR. If they may have paid already, call them first: no "
            'refund will be listed.',
      _ => '',
    };
    return BusyButton(
      label: 'Cancel order',
      outlined: true,
      danger: true,
      onPressed: () => showActionSheet(
        context,
        ConfirmSheet(
          title: 'Cancel ${order.orderNo}?',
          message:
              "The items go back in stock and the customer is told. You can't undo this.$money",
          keep: 'Keep order',
          confirm: 'Cancel order',
          danger: true,
          field: 'Reason, shown to the customer',
          required: true,
          onConfirm: (reason) async {
            await OrderActions.moveTo(
              order.id,
              AdminStatusBodyStatusEnum.cancelled,
              reason: reason,
            );
            showMessage('${order.orderNo} cancelled');
          },
        ),
      ),
    );
  }
}
