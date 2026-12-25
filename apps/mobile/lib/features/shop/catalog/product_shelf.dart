import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/cart.dart';
import 'add_button.dart';
import 'card_parts.dart';
import 'product_photo.dart';

/// The photo on its tile, with the + on the corner, hanging a little over the edge. The tile gets
/// an outline while any size of the product is in the cart.
class ProductShelf extends StatelessWidget {
  const ProductShelf({
    super.key,
    required this.product,
    required this.variant,
    this.pressed = false,
  });

  final Product product;
  final Variant variant;
  final bool pressed;

  /// How far the + hangs over the bottom edge.
  static const overhang = 8.0;

  @override
  Widget build(BuildContext context) {
    final button = AddButton(product: product, variant: variant);
    return Stack(
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: overhang),
          child: AspectRatio(
            aspectRatio: 1,
            child: AnimatedScale(
              scale: pressed ? 0.97 : 1,
              duration: const Duration(milliseconds: 120),
              child: Obx(
                () => PhotoTile(
                  product.images.firstOrNull?.sm,
                  radius: 14,
                  padding: 7,
                  muted: variant.stock <= 0,
                  selected: product.variants.any((v) => Cart.to.qtyOf(v.id) > 0),
                ),
              ),
            ),
          ),
        ),
        Positioned(
          top: 6,
          left: 6,
          right: 6,
          child: Align(alignment: Alignment.topLeft, child: LowStock(variant)),
        ),
        if (variant.stock > 0)
          Positioned(right: 0, bottom: 0, child: button)
        else
          Positioned(
            left: 6,
            right: 6,
            bottom: overhang + 6,
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.bottomRight,
              child: button,
            ),
          ),
      ],
    );
  }
}
