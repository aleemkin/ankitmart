import 'dart:math';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/states.dart';
import 'panel.dart';

/// Items total, fees and the total, for a cart or an order. [children] go below the total.
class Bill extends StatelessWidget {
  const Bill({super.key, required this.amounts, this.totalLabel = 'Total', this.children});

  Bill.quote(CartQuote quote, {super.key, this.children})
    : totalLabel = 'To pay',
      amounts = OrderAmounts(
        subtotal: quote.subtotal,
        deliveryFee: quote.deliveryFee,
        expressFee: quote.expressFee,
        total: quote.total,
      );

  final OrderAmounts amounts;
  final String totalLabel;
  final List<Widget>? children;

  @override
  Widget build(BuildContext context) {
    final free = amounts.deliveryFee == 0;
    return Column(
      spacing: 10,
      children: [
        BillRow('Items total', formatPaise(amounts.subtotal)),
        BillRow(
          'Delivery fee',
          free ? 'Free' : formatPaise(amounts.deliveryFee),
          color: free ? context.colors.success : null,
        ),
        if (amounts.expressFee > 0) BillRow('Express delivery', formatPaise(amounts.expressFee)),
        const Divider(height: 5),
        BillRow(totalLabel, formatPaise(amounts.total), strong: true),
        ...?children,
      ],
    );
  }
}

/// One line of a bill: what it's for on the left, the amount or words on the right.
class BillRow extends StatelessWidget {
  const BillRow(this.label, this.value, {super.key, this.strong = false, this.color});
  final String label, value;
  final bool strong;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final weight = strong ? FontWeight.w800 : FontWeight.w500;
    final size = strong ? 17.0 : 14.0;
    return MergeSemantics(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        spacing: 16,
        children: [
          Flexible(
            child: Text(
              label,
              style: TextStyle(color: strong ? c.ink : c.ink2, fontWeight: weight, fontSize: size),
            ),
          ),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: TextStyle(
                color: color ?? c.ink,
                fontWeight: strong ? weight : FontWeight.w600,
                fontSize: size,
                fontFeatures: tabular,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

extension NothingToOrder on CartQuote {
  /// No item can be ordered, so the fees alone would be the total. Prices are always above ₹0.
  bool get nothingToOrder => subtotal == 0;
}

/// What the cart costs, or grey lines until the API has priced it.
class BillCard extends StatelessWidget {
  const BillCard({super.key, required this.quote, required this.updating});
  final CartQuote? quote;

  /// The amounts are for the cart before the last change, so they're shown faded.
  final bool updating;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final quote = this.quote;
    // How much less than MRP the customer pays for the items they can order.
    final saved = [
      for (final line in quote?.lines ?? const <CartLine>[])
        if (line.problem == null) max(0, line.mrp - line.price) * line.qty,
    ].fold(0, (sum, amount) => sum + amount);
    return Panel(
      title: 'Bill',
      child: quote == null
          ? const Column(
              spacing: 10,
              children: [Skeleton(height: 18), Skeleton(height: 18), Skeleton(height: 24)],
            )
          : AnimatedOpacity(
              opacity: updating ? 0.45 : 1,
              duration: const Duration(milliseconds: 150),
              child: quote.nothingToOrder
                  ? const Text('Nothing in your cart can be ordered yet.')
                  : Bill.quote(
                      quote,
                      children: [
                        if (saved > 0)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                            decoration: BoxDecoration(
                              color: c.successSoft,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: BillRow('You save on MRP', formatPaise(saved), color: c.success),
                          ),
                      ],
                    ),
            ),
    );
  }
}
