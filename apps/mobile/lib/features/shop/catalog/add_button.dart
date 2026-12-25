import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../core/state/cart.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/theme/app_colors.dart';
import '../../../go.dart';
import 'qty_stepper.dart';

export 'qty_stepper.dart' show QtyStepper;

/// ADD for one size of a product, which turns into − 2 + once it's in the cart. Without a delivery
/// location it asks for one first, because what can be ordered depends on the pincode.
/// [large] fills the width, for the product page.
class AddButton extends StatelessWidget {
  const AddButton({super.key, required this.product, required this.variant, this.large = false});
  final Product product;
  final Variant variant;
  final bool large;

  void _add() {
    if (DeliveryLocation.to.area.value == null) {
      unawaited(Go.location(reason: 'Set your delivery pincode to add items to your cart.'));
      return;
    }
    unawaited(HapticFeedback.lightImpact());
    Cart.to.add(CartItem.of(product, variant));
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    if (variant.stock <= 0) {
      return large
          ? const SizedBox(
              width: double.infinity,
              child: FilledButton(onPressed: null, child: Text('Out of stock')),
            )
          : Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(color: c.card, borderRadius: BorderRadius.circular(10)),
              child: Text(
                'Out of stock',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: c.ink2),
              ),
            );
    }
    final name = '${product.name} ${variant.label}';
    return Obx(() {
      final inCart = Cart.to.qtyOf(variant.id) > 0;
      if (!large) {
        return CompactStepper(
          variantId: variant.id,
          name: name,
          max: variant.stock,
          onAdd: _add,
          expanded: inCart,
        );
      }
      if (inCart) {
        return QtyStepper(variantId: variant.id, name: name, max: variant.stock, large: true);
      }
      return SizedBox(
        width: double.infinity,
        child: FilledButton.icon(
          onPressed: _add,
          icon: const Icon(Icons.add_rounded, size: 20),
          label: const Text('Add to cart'),
        ),
      );
    });
  }
}
