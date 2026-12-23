import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/widgets/states.dart';
import 'card_parts.dart';
import 'price_tag.dart';
import 'product_shelf.dart';

/// One product in a row or a grid. The photo's tile is the shelf: the price hangs under it as a
/// paper tag, and the + sits on its corner and opens in place.
///
/// Give it the height [extent] says, so that all cards in a row are equally tall. Everything that
/// some products don't have comes last, so the gaps it leaves are at the bottom.
class ProductCard extends StatefulWidget {
  const ProductCard({super.key, required this.product});
  final Product product;

  /// How tall a card of this width is, at the phone's text size.
  static double extent(BuildContext context, double width) =>
      width +
      ProductShelf.overhang +
      PriceTag.height(context) +
      6 +
      ProductName.height(context) +
      SizeLine.height(context);

  @override
  State<ProductCard> createState() => _ProductCardState();
}

class _ProductCardState extends State<ProductCard> with ChosenSize {
  bool _pressed = false;

  @override
  Product get product => widget.product;

  @override
  Widget build(BuildContext context) {
    final variant = this.variant;
    if (variant == null) return const SizedBox.shrink();
    return ProductLink(
      product: product,
      variant: variant,
      onPressed: (pressed) => setState(() => _pressed = pressed),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ProductShelf(product: product, variant: variant, pressed: _pressed),
          Expanded(
            child: ClipRect(
              child: OverflowBox(
                alignment: Alignment.topLeft,
                maxHeight: double.infinity,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      height: PriceTag.height(context),
                      child: PriceTag(price: variant.price, mrp: variant.mrp),
                    ),
                    const SizedBox(height: 6),
                    ProductName(product.name),
                    SizeLine(product: product, variant: variant, onPick: pickSize),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// A grey card while products load.
class ProductCardSkeleton extends StatelessWidget {
  const ProductCardSkeleton({super.key});

  @override
  Widget build(BuildContext context) => const Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      AspectRatio(aspectRatio: 1, child: Skeleton(radius: 18)),
      SizedBox(height: 12),
      Skeleton(width: 62, height: 24, radius: 6),
      SizedBox(height: 8),
      Skeleton(height: 12),
      SizedBox(height: 6),
      Skeleton(width: 80, height: 12),
    ],
  );
}
