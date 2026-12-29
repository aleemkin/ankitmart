import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/text/labels.dart';
import '../../../core/widgets/feedback.dart';
import '../deliveries/order_parts.dart';
import '../deliveries/order_text.dart';
import 'action_sheet.dart';
import 'confirm_sheet.dart';
import 'deliver_sheet.dart';
import 'order_actions.dart';
import 'order_details.dart';

/// How the order is paid, and checking a UPI payment against the bank account.
class PaymentPanel extends StatelessWidget {
  const PaymentPanel(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final payment = order.payment;
    final hint = collectHint(order);
    final utr = payment.utr ?? '';
    final toRecord =
        payment.status == PaymentStatus.rejected && order.status == OrderStatus.delivered;
    return Panel(
      title: paymentMethodLabel(payment.method),
      children: [
        PayLine(order),
        // Always here: customers call about it, and a refund goes where it came from.
        if (utr.isNotEmpty) DetailRow('UTR', utr, copy: true),
        if (hint != null) Text(hint, style: const TextStyle(height: 1.4)),
        if (toCheck(order)) _Check(order),
        if (toRecord) _Collect(order),
        if (payment.status == PaymentStatus.rejected) _Found(order),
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
          'Check your bank or UPI app for $total with this UTR.',
          style: const TextStyle(height: 1.4),
        ),
        FilledButton(
          onPressed: () => showActionSheet(
            context,
            ConfirmSheet(
              title: 'Did $total reach you?',
              message:
                  'Check your bank or UPI app first. '
                  "${customerSees(order, 'the payment was received')}You can't undo this.",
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
                  "${customerSees(order, "we couldn't find it")}They can't send another UTR: "
                  '${_afterRejecting(order.status)} If the money turns up later, you can still mark '
                  'it as received.',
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

/// The money turned up after all, or the UTR was misread.
class _Found extends StatelessWidget {
  const _Found(this.order);
  final AdminOrder order;

  static const _thenRefund = 'It then has to be refunded: this page shows how. ';

  @override
  Widget build(BuildContext context) => OutlinedButton(
    onPressed: () => showActionSheet(
      context,
      ConfirmSheet(
        title: 'Did ${formatPaise(order.amounts.total)} reach you after all?',
        message:
            'Check your bank or UPI app first. '
            '${customerSees(order, 'the payment was received')}'
            '${order.status == OrderStatus.cancelled ? _thenRefund : ''}'
            "You can't undo this.",
        confirm: 'Yes, money received',
        onConfirm: (_) async {
          await OrderActions.verifyPayment(order.id);
          showMessage('Payment marked as received');
        },
      ),
    ),
    child: const Text('I found the payment'),
  );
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
  Widget build(BuildContext context) {
    final total = formatPaise(widget.order.amounts.total);
    final wayToPay = widget.order.customer.id == null
        ? "The payment of $total wasn't found, and the customer has deleted their account, so you "
              "can't reach them any more. If they still pay you, tap how they paid."
        : "The payment wasn't found. Once the customer has paid you $total, tap how they paid.";
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        Text(
          "$wayToPay It's recorded at once and can't be changed.",
          style: const TextStyle(height: 1.4),
        ),
        CollectButtons(onChoose: _busy ? null : _record),
      ],
    );
  }
}
