import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/api/api.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/ask_sheet.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import '../../../core/widgets/states.dart';
import 'order_controller.dart';

/// What cancelling means for the money. Only a payment whose UTR was sent can be refunded.
String cancelConsequence(OrderPayment payment) => switch (payment.status) {
  PaymentStatus.verified => "We'll send your UPI payment back to you. You can't undo this.",
  PaymentStatus.submitted =>
    "Once we find your UPI payment, we'll send it back to you. You can't undo this.",
  PaymentStatus.pending when payment.method == PaymentMethod.upi =>
    'Already paid? Send us the UTR number first, so we can send your money back. '
        "You can't undo this.",
  _ => "You can't undo this.",
};

/// The customer can cancel until the order is packed.
class CancelOrder extends StatelessWidget {
  const CancelOrder({super.key, required this.controller, required this.order});
  final OrderController controller;
  final Order order;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 8,
    children: [
      OutlinedButton(
        style: OutlinedButton.styleFrom(foregroundColor: context.colors.danger),
        onPressed: () => openSheet<void>(
          CancelSheet(controller: controller, order: order),
          context: context,
          closable: false,
        ),
        child: const Text('Cancel order'),
      ),
      Text(
        'You can cancel until your order is packed.',
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodySmall,
      ),
    ],
  );
}

/// Asks before cancelling. It stays open if that fails, so the customer can try again. Once it's
/// being sent it can't be stopped, so the sheet can't be closed as if it were.
class CancelSheet extends StatefulWidget {
  const CancelSheet({super.key, required this.controller, required this.order});
  final OrderController controller;
  final Order order;

  @override
  State<CancelSheet> createState() => _CancelSheetState();
}

class _CancelSheetState extends State<CancelSheet> {
  /// One tap instead of typing. The text can still be changed.
  static const _reasons = ['Ordered by mistake', 'Want to change items', 'Comes too late'];

  final _reason = TextEditingController();
  bool _busy = false;
  String? _problem;

  Future<void> _cancel() async {
    setState(() {
      _busy = true;
      _problem = null;
    });
    try {
      await widget.controller.cancel(_reason.text.trim());
      if (mounted) Navigator.of(context).pop();
      showMessage('Your order was cancelled');
    } on ApiProblem catch (problem) {
      if (mounted) setState(() => _problem = problem.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_busy,
    child: AskSheet(
      icon: Icons.remove_shopping_cart_rounded,
      title: 'Cancel order ${widget.order.orderNo}?',
      message: cancelConsequence(widget.order.payment),
      danger: true,
      children: [
        ValueListenableBuilder(
          valueListenable: _reason,
          builder: (_, value, _) => Wrap(
            spacing: 8,
            alignment: WrapAlignment.center,
            children: [
              for (final reason in _reasons)
                ChoiceChip(
                  label: Text(reason),
                  showCheckmark: false,
                  selected: value.text == reason,
                  onSelected: _busy ? null : (on) => _reason.text = on ? reason : '',
                ),
            ],
          ),
        ),
        TextField(
          controller: _reason,
          enabled: !_busy,
          maxLength: 200,
          minLines: 1,
          maxLines: 3,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(labelText: 'Reason (optional)', counterText: ''),
        ),
        if (_problem != null)
          Semantics(
            liveRegion: true,
            child: Notice(tone: NoticeTone.error, message: _problem),
          ),
        BusyButton(label: 'Cancel order', danger: true, onPressed: _cancel),
        KeepButton('Keep order', enabled: !_busy),
      ],
    ),
  );
}
