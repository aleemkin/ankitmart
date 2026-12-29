import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import '../deliveries/order_text.dart';
import 'action_sheet.dart';
import 'confirm_sheet.dart';
import 'order_actions.dart';

/// Cancelling needs a reason, which the customer sees. Stock goes back at once.
class CancelButton extends StatelessWidget {
  const CancelButton(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final payment = order.payment;
    final money = switch (payment.status) {
      PaymentStatus.submitted ||
      PaymentStatus.verified => ' The UPI payment then shows as a refund to send.',
      PaymentStatus.pending when payment.method == PaymentMethod.upi =>
        " The customer hasn't sent a UTR. If they may have paid already, call them first: "
            "${order.customer.isBlocked ? 'no refund will be listed.' : 'a refund is only listed once they send it.'}",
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
              'The items go back in stock, so customers can order them again. If something has run '
              'out, set its stock to 0 afterwards, on the website under Products. '
              "${customerSees(order, 'it was cancelled')}Call them if they're waiting. You can't "
              'undo this.$money',
          keep: 'Keep order',
          confirm: 'Cancel order',
          danger: true,
          field: 'Reason, shown to the customer',
          help: staysWithOrder,
          required: true,
          onConfirm: _cancel,
        ),
      ),
    );
  }

  Future<void> _cancel(String reason) async {
    final cancelled = await OrderActions.moveTo(
      order.id,
      AdminStatusBodyStatusEnum.cancelled,
      reason: reason,
    );
    // From the answer: the customer may have sent a UTR while the sheet was open.
    final refund = cancelled.payment.refund?.status == RefundStatus.pending;
    showMessage(
      '${order.orderNo} cancelled'
      '${refund ? '. Its UPI payment of ${formatPaise(order.amounts.total)} has to be refunded.' : ''}',
    );
  }
}
