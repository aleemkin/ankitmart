import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/state/cart.dart';
import '../../../core/theme/app_colors.dart';
import 'add_button.dart';
import 'card_parts.dart';
import 'price_tag.dart';
import 'product_photo.dart';
import 'unit_price.dart';

/// Every size of a product, each with its own price and stepper. Returns the size that was tapped,
/// or null when the sheet was just closed.
Future<Variant?> showSizes(BuildContext context, Product product) => showModalBottomSheet<Variant>(
  context: context,
  isScrollControlled: true,
  constraints: BoxConstraints(maxWidth: 560, maxHeight: MediaQuery.sizeOf(context).height * 0.8),
  builder: (context) => SafeArea(top: false, child: _Sizes(product)),
);

class _Sizes extends StatelessWidget {
  const _Sizes(this.product);
  final Product product;

  @override
  Widget build(BuildContext context) => Column(
    mainAxisSize: MainAxisSize.min,
    children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 14),
        child: Row(
          spacing: 14,
          children: [
            SizedBox.square(
              dimension: 56,
              child: PhotoTile(product.images.firstOrNull?.sm, radius: 14, padding: 5),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    product.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  Text('Choose a size', style: Theme.of(context).textTheme.bodySmall),
                ],
              ),
            ),
          ],
        ),
      ),
      Flexible(
        child: ListView.separated(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          itemCount: product.variants.length,
          separatorBuilder: (_, _) => const SizedBox(height: 10),
          itemBuilder: (_, index) => _SizeRow(product: product, variant: product.variants[index]),
        ),
      ),
    ],
  );
}

class _SizeRow extends StatelessWidget {
  const _SizeRow({required this.product, required this.variant});
  final Product product;
  final Variant variant;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    // One unit for all, so the sizes can be compared.
    final unit = unitPrice(
      variant.label,
      variant.price,
      bulk: product.variants.any((v) => isBulk(v.label)),
      always: true,
    );
    final low = lowStockText(variant.stock);
    return Obx(() {
      final inCart = Cart.to.qtyOf(variant.id) > 0;
      return Material(
        color: c.card,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: inCart ? c.primary : c.border, width: inCart ? 1.5 : 1),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => Navigator.pop(context, variant),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 12, 12),
            child: Row(
              spacing: 8,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text.rich(
                        TextSpan(
                          text: variant.label,
                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                          children: [
                            if (unit != null)
                              TextSpan(
                                text: '   $unit',
                                style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w500,
                                  color: c.ink3,
                                ),
                              ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 8),
                      PriceTag(price: variant.price, mrp: variant.mrp),
                      if (low != null) ...[
                        const SizedBox(height: 6),
                        Text(
                          low,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: c.offer,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                AddButton(product: product, variant: variant),
              ],
            ),
          ),
        ),
      );
    });
  }
}
