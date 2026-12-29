import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/cupertino.dart' show CupertinoIcons;
import 'package:flutter/material.dart';

import '../../../core/device/links.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import 'order_text.dart';

/// A fact about an order: a small icon and plain words. They're all alike, so that a list of orders
/// stays calm to read; the words say what matters, such as "Overdue".
class _Line extends StatelessWidget {
  const _Line(this.icon, this.text);
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Row(
      spacing: 7,
      children: [
        Icon(icon, size: 17, color: c.ink3),
        Expanded(
          child: Text(
            text,
            style: TextStyle(fontSize: 14, color: c.ink2, fontFeatures: tabular),
          ),
        ),
      ],
    );
  }
}

/// The number that push messages and customers on the phone use.
class OrderNumber extends StatelessWidget {
  const OrderNumber(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) => Text(
    order.orderNo,
    style: TextStyle(fontSize: 13, color: context.colors.ink3, fontFeatures: tabular),
  );
}

/// When it's due.
class DueLine extends StatelessWidget {
  const DueLine(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) =>
      _Line(isExpress(order) ? CupertinoIcons.bolt : CupertinoIcons.clock, dueText(order));
}

/// The payment: what's done, or what's left to do.
class PayLine extends StatelessWidget {
  const PayLine(this.order, {super.key});
  final AdminOrder order;

  @override
  Widget build(BuildContext context) =>
      _Line(CupertinoIcons.creditcard, paymentSummary(order).text);
}

/// What to bring, and how far it is if that's known.
class ItemsLine extends StatelessWidget {
  const ItemsLine(this.order, {super.key, this.metres});
  final AdminOrder order;
  final double? metres;

  @override
  Widget build(BuildContext context) => _Line(
    CupertinoIcons.bag,
    [plural(unitCount(order), 'item'), if (metres != null) distanceText(metres!)].join(', '),
  );
}

/// Call the person receiving the order, and open the phone's map app at the delivery pin. Nothing
/// is shown for what's missing, such as after the customer deleted their account.
class ContactButtons extends StatelessWidget {
  const ContactButtons(this.address, {super.key});
  final OrderAddress address;

  static bool hasAny(OrderAddress address) => address.phone.isNotEmpty || address.location != null;

  @override
  Widget build(BuildContext context) {
    final style = OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10));
    final pin = address.location;
    return Row(
      spacing: 10,
      children: [
        if (address.phone.isNotEmpty)
          Expanded(
            child: OutlinedButton.icon(
              style: style,
              onPressed: () => callPhone(address.phone),
              icon: const Icon(Icons.call_outlined, size: 19),
              label: Text('Call', semanticsLabel: 'Call ${formatPhone(address.phone)}'),
            ),
          ),
        if (pin != null)
          Expanded(
            child: OutlinedButton.icon(
              style: style,
              onPressed: () => navigateTo(pin.lat.toDouble(), pin.lng.toDouble(), address.name),
              icon: const Icon(Icons.near_me_outlined, size: 19),
              label: const Text('Navigate'),
            ),
          ),
      ],
    );
  }
}
