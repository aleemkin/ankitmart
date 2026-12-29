import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/cart.dart';
import '../../../core/text/format.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../go.dart';
import '../layout/shop_shell.dart';

/// The bar above the bottom edge with what's in the cart and "View cart". Takes no space while the
/// cart is empty.
class CartBar extends StatelessWidget {
  const CartBar({super.key});

  @override
  Widget build(BuildContext context) {
    // In the shop's tabs the navigation bar is below it, and that one keeps clear of the edge.
    final last = context.findAncestorWidgetOfExactType<ShopShell>() == null;
    return Obx(() {
      final count = Cart.to.count;
      final total = Cart.to.total;
      return AnimatedSize(
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        alignment: Alignment.topCenter,
        child: count == 0
            ? const SizedBox(width: double.infinity)
            : SafeArea(
                top: false,
                bottom: last,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 6, 12, 8),
                  child: _Bar(count: count, total: total),
                ),
              ),
      );
    });
  }
}

class _Bar extends StatelessWidget {
  const _Bar({required this.count, required this.total});
  final int count, total;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final text = TextStyle(
      color: c.onPrimary,
      fontWeight: FontWeight.w700,
      fontSize: 15,
      fontFeatures: tabular,
    );
    return Semantics(
      button: true,
      child: Material(
        color: c.primary,
        elevation: 3,
        borderRadius: BorderRadius.circular(16),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: Go.cart,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 52),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              child: Row(
                children: [
                  Icon(Icons.shopping_bag_outlined, color: c.onPrimary, size: 22),
                  const SizedBox(width: 10),
                  // With large text the amount, then "View cart", go below: never cut short.
                  Expanded(
                    child: Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      spacing: 8,
                      children: [
                        Wrap(
                          children: [
                            Text('${plural(count, 'item')}  ·  ', style: text),
                            Text(formatPaise(total), style: text),
                          ],
                        ),
                        Text('View cart', style: text),
                      ],
                    ),
                  ),
                  Icon(Icons.chevron_right_rounded, color: c.onPrimary, size: 22),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
