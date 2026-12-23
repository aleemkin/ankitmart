import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../go.dart';
import 'next_step_button.dart';
import 'order_parts.dart';
import 'order_text.dart';

/// An order in the list or on the map: who, where, when, the money, and what to do next.
class DeliveryCard extends StatelessWidget {
  const DeliveryCard({super.key, required this.order, this.metres});
  final AdminOrder order;

  /// How far it is from the admin, if that's known.
  final double? metres;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final address = order.address;
    final open = isOpen(order.status);
    final landmark = address.landmark ?? '';
    final details = [
      order.orderNo,
      plural(unitCount(order), 'item'),
      if (open && metres != null) distanceText(metres!),
    ].join(' · ');

    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: () => Go.adminOrder(order.id),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 8,
                children: [
                  Row(
                    spacing: 8,
                    children: [
                      Expanded(child: DueLine(order)),
                      Expanded(
                        child: Align(
                          alignment: Alignment.centerRight,
                          child: StatusChip(order.status),
                        ),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 2,
                          children: [
                            Text(
                              address.name.isEmpty ? 'Deleted account' : address.name,
                              style: Theme.of(context).textTheme.titleLarge,
                            ),
                            // Empty once the customer has deleted their account.
                            if (address.line1.isNotEmpty)
                              Text(
                                landmark.isEmpty ? address.line1 : '${address.line1}, $landmark',
                                style: const TextStyle(height: 1.35),
                              ),
                            Text(details, style: TextStyle(fontSize: 13, color: c.ink3)),
                          ],
                        ),
                      ),
                      Icon(Icons.chevron_right_rounded, color: c.ink3),
                    ],
                  ),
                  PayLine(order),
                ],
              ),
            ),
          ),
          if (open)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 10,
                children: [
                  if (ContactButtons.hasAny(address)) ContactButtons(address),
                  NextStepButton(order: order),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
