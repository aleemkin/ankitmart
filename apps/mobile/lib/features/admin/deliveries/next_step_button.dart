import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/labels.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import 'action_sheet.dart';
import 'deliver_sheet.dart';
import 'order_actions.dart';

/// The one button that moves the order to its next step.
class NextStepButton extends StatefulWidget {
  const NextStepButton({super.key, required this.order});
  final AdminOrder order;

  @override
  State<NextStepButton> createState() => _NextStepButtonState();
}

class _NextStepButtonState extends State<NextStepButton> {
  /// The next step's button takes the same place, and orders never go back: a quick second tap
  /// must not land on it. So it waits a second after the new step is on screen.
  OrderStatus? _leaving;
  Timer? _timer;

  @override
  void didUpdateWidget(NextStepButton old) {
    super.didUpdateWidget(old);
    if (widget.order.status != old.order.status) {
      _leaving = old.order.status;
      _timer?.cancel();
      _timer = Timer(const Duration(seconds: 1), () => setState(() => _leaving = null));
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _move(AdminStatusBodyStatusEnum next) async {
    try {
      final order = await OrderActions.moveTo(widget.order.id, next);
      showMessage('${order.orderNo}: ${orderStatusLabel(order.status).toLowerCase()}');
    } catch (error) {
      showProblem(error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final step = switch (widget.order.status) {
      OrderStatus.placed => (
        'Confirm order',
        Icons.thumb_up_alt_outlined,
        AdminStatusBodyStatusEnum.confirmed,
      ),
      OrderStatus.confirmed => (
        'Mark packed',
        Icons.inventory_2_outlined,
        AdminStatusBodyStatusEnum.packed,
      ),
      OrderStatus.packed => (
        'Out for delivery',
        Icons.delivery_dining_rounded,
        AdminStatusBodyStatusEnum.outForDelivery,
      ),
      _ => null,
    };
    if (step == null && widget.order.status != OrderStatus.outForDelivery) {
      return const SizedBox.shrink();
    }
    final waiting = _leaving != null;
    if (step == null) {
      return FilledButton.icon(
        onPressed: waiting
            ? null
            : () => showActionSheet(context, DeliverSheet(order: widget.order)),
        icon: const Icon(Icons.check_circle_outline_rounded, size: 20),
        label: const Text('Mark delivered'),
      );
    }
    final (label, icon, next) = step;
    return BusyButton(label: label, icon: icon, onPressed: waiting ? null : () => _move(next));
  }
}
