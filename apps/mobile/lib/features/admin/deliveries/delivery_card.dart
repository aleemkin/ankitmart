import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/device/links.dart';
import '../../../core/text/format.dart';
import '../../../core/text/labels.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/order_look.dart';
import '../../../go.dart';
import '../order/next_step_button.dart';
import 'order_parts.dart';
import 'order_text.dart';

/// One stop, read from top to bottom: who and where, when, the money, then what to do. A tap opens
/// the whole order. One that's done is a single line.
class DeliveryCard extends StatelessWidget {
  const DeliveryCard({super.key, required this.order, this.number, this.metres});
  final AdminOrder order;

  /// Its place in the list, which is also its number on the map.
  final int? number;

  /// How far it is from the admin, if that's known.
  final double? metres;

  @override
  Widget build(BuildContext context) {
    if (!isOpen(order.status)) return _Done(order);
    final c = context.colors;
    final address = order.address;
    final landmark = address.landmark ?? '';
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: () => Go.adminOrder(order.id),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 12,
                children: [
                  if (number != null) _Number(number!),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 5,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 8,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    address.name.isEmpty ? 'Deleted account' : address.name,
                                    style: const TextStyle(
                                      fontSize: 16.5,
                                      height: 1.3,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  OrderNumber(order),
                                ],
                              ),
                            ),
                            ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 140),
                              child: Text(
                                orderStatusLabel(order.status),
                                textAlign: TextAlign.end,
                                style: TextStyle(fontSize: 13, height: 1.6, color: c.ink2),
                              ),
                            ),
                          ],
                        ),
                        // Empty once the customer has deleted their account.
                        if (address.line1.isNotEmpty)
                          Text(
                            landmark.isEmpty ? address.line1 : '${address.line1}, $landmark',
                            style: TextStyle(height: 1.35, color: c.ink2),
                          ),
                        DueLine(order),
                        PayLine(order),
                        ItemsLine(order, metres: metres),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const Divider(),
          Padding(
            padding: const EdgeInsets.all(10),
            child: Row(
              spacing: 4,
              children: [
                if (address.phone.isNotEmpty)
                  _Quick(
                    icon: Icons.call_rounded,
                    label: 'Call',
                    semantics: 'Call ${formatPhone(address.phone)}',
                    onTap: () => callPhone(address.phone),
                  ),
                if (address.location case final pin?)
                  _Quick(
                    icon: Icons.near_me_rounded,
                    label: 'Navigate',
                    onTap: () => navigateTo(pin.lat.toDouble(), pin.lng.toDouble(), address.name),
                  ),
                const SizedBox(width: 4),
                Expanded(
                  child: FilledButtonTheme(
                    // The buttons beside it leave less room for its words.
                    data: FilledButtonThemeData(
                      style: const ButtonStyle(
                        padding: WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 10)),
                      ).merge(FilledButtonTheme.of(context).style),
                    ),
                    child: NextStepButton(order: order),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Number extends StatelessWidget {
  const _Number(this.number);
  final int number;

  @override
  Widget build(BuildContext context) => CircleAvatar(
    radius: 14,
    backgroundColor: context.colors.ink,
    child: Text(
      '$number',
      textScaler: TextScaler.noScaling,
      style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: context.colors.card),
    ),
  );
}

/// A small action with its name under it.
class _Quick extends StatelessWidget {
  const _Quick({required this.icon, required this.label, this.semantics, required this.onTap});
  final IconData icon;
  final String label;
  final String? semantics;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = context.colors.primary;
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: onTap,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 60, minHeight: 50),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          spacing: 2,
          children: [
            Icon(icon, size: 21, color: color),
            Text(
              label,
              semanticsLabel: semantics,
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: color),
            ),
          ],
        ),
      ),
    );
  }
}

/// Delivered or cancelled: who it was for and the money.
class _Done extends StatelessWidget {
  const _Done(this.order);
  final AdminOrder order;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final name = order.address.name;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => Go.adminOrder(order.id),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(
            spacing: 12,
            children: [
              Icon(
                statusIcon(order.status),
                color: statusColors(c, order.status).foreground,
                size: 24,
                semanticLabel: orderStatusLabel(order.status),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 2,
                  children: [
                    Text(
                      name.isEmpty ? 'Deleted account' : name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    OrderNumber(order),
                    Text(paymentSummary(order).text, style: TextStyle(fontSize: 13, color: c.ink2)),
                  ],
                ),
              ),
              Text(
                formatPaise(order.amounts.total),
                style: const TextStyle(fontWeight: FontWeight.w800, fontFeatures: tabular),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
