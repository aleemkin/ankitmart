import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/labels.dart';
import '../../../core/theme/order_look.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/feedback.dart';
import '../tracking/delivery_tracker.dart';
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
      final done = '${order.orderNo}: ${orderStatusLabel(order.status).toLowerCase()}';
      final tracker = DeliveryTracker.to;
      if (order.status != OrderStatus.outForDelivery || tracker.isActive) return showMessage(done);
      // Sharing ends when no order is out, so it has to be started again for this one.
      tracker.note.value = null;
      showMessage(
        "$done. The customer can't see where you are yet.",
        action: 'Start delivery',
        onAction: tracker.start,
      );
    } catch (error) {
      showProblem(error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final step = switch (widget.order.status) {
      OrderStatus.placed => (
        'Confirm order',
        statusIcon(OrderStatus.confirmed),
        AdminStatusBodyStatusEnum.confirmed,
      ),
      OrderStatus.confirmed => (
        'Mark packed',
        statusIcon(OrderStatus.packed),
        AdminStatusBodyStatusEnum.packed,
      ),
      OrderStatus.packed => (
        'Out for delivery',
        statusIcon(OrderStatus.outForDelivery),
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
        icon: Icon(statusIcon(OrderStatus.delivered), size: 20),
        label: const Text('Mark delivered'),
      );
    }
    final (label, icon, next) = step;
    return BusyButton(label: label, icon: icon, onPressed: waiting ? null : () => _move(next));
  }
}
