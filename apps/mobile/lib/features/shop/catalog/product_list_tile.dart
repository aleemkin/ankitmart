import 'dart:math';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/widgets/states.dart';
import 'card_parts.dart';
import 'price_tag.dart';
import 'product_shelf.dart';

/// The product card laid on its side, for search results: names are easier to scan in a list.
class ProductListTile extends StatefulWidget {
  const ProductListTile({super.key, required this.product, this.onOpen});
  final Product product;
  final VoidCallback? onOpen;

  /// As wide as the opened stepper on it.
  static const _photo = 116.0;

  /// How tall every tile is, at the phone's text size.
  static double extent(BuildContext context) => max(
    _photo + ProductShelf.overhang,
    ProductName.height(context) + SizeLine.height(context) + PriceTag.height(context) + 8,
  );

  @override
  State<ProductListTile> createState() => _ProductListTileState();
}

class _ProductListTileState extends State<ProductListTile> with ChosenSize {
  @override
  Product get product => widget.product;

  @override
  Widget build(BuildContext context) {
    final variant = this.variant;
    if (variant == null) return const SizedBox.shrink();
    return ProductLink(
      product: product,
      variant: variant,
      onOpen: widget.onOpen,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 16,
        children: [
          SizedBox(
            width: ProductListTile._photo,
            child: ProductShelf(product: product, variant: variant),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ProductName(product.name),
                  SizedBox(
                    height: SizeLine.height(context),
                    child: Align(
                      alignment: Alignment.topLeft,
                      child: SizeLine(product: product, variant: variant, onPick: pickSize),
                    ),
                  ),
                  SizedBox(
                    height: PriceTag.height(context),
                    child: PriceTag(price: variant.price, mrp: variant.mrp),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class ProductListTileSkeleton extends StatelessWidget {
  const ProductListTileSkeleton({super.key});

  @override
  Widget build(BuildContext context) => const Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 16,
    children: [
      Skeleton(width: 116, height: 116, radius: 18),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            SizedBox(height: 0),
            Skeleton(height: 13),
            Skeleton(width: 70, height: 12),
            Skeleton(width: 62, height: 26, radius: 6),
          ],
        ),
      ),
    ],
  );
}
