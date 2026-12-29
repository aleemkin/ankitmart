import 'package:ankitmart_api/ankitmart_api.dart' hide ProductPage;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/state/delivery_location.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/scoped.dart';
import '../../../../core/widgets/shop_bar.dart';
import '../../../../core/widgets/states.dart';
import '../../../../go.dart';
import '../../cart/cart_bar.dart';
import '../add_button.dart';
import '../catalog_data.dart';
import '../price_tag.dart';
import '../product_row.dart';
import 'product_controller.dart';
import 'product_details.dart';
import 'product_gallery.dart';
import 'size_choice.dart';

/// One product: its photos, sizes, price and what the shop says about it.
class ProductPage extends StatelessWidget {
  const ProductPage({super.key, required this.slug, this.variantId});
  final String slug;

  /// The size to start with, if it still exists.
  final String? variantId;

  @override
  Widget build(BuildContext context) => Scoped(
    create: () => ProductController(slug, variantId),
    builder: (context, controller) => Scaffold(
      appBar: AppBar(
        backgroundColor: context.colors.tile,
        actions: [
          IconButton(
            tooltip: 'Search products',
            onPressed: Go.search,
            icon: const Icon(Icons.search_rounded),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: ResourceView(
        resource: controller.answer,
        skeleton: const _Skeleton(),
        builder: (context, answer) => switch (answer.product) {
          final product? => _Body(controller, product, soldHere: answer.soldHere),
          null => EmptyState(
            lottie: 'empty-box',
            title: "This product isn't available",
            message: "It may have been removed, or it isn't sold in your area.",
            action: 'Back to the shop',
            onAction: Go.shop,
          ),
        },
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Obx(
              () => switch (controller.answer.data.value) {
                (product: final product?, soldHere: true) => _AddBar(controller, product),
                _ => const SizedBox.shrink(),
              },
            ),
            const CartBar(),
          ],
        ),
      ),
    ),
  );
}

class _Body extends StatelessWidget {
  const _Body(this.controller, this.product, {required this.soldHere});
  final ProductController controller;
  final Product product;
  final bool soldHere;

  @override
  Widget build(BuildContext context) {
    final area = DeliveryLocation.to.area.value;
    return Obx(() {
      final variant = controller.variantOf(product);
      final category = Categories.to.byId(product.categoryId);
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.only(bottom: 20),
        children: [
          ProductGallery(product: product, muted: variant == null || variant.stock <= 0),
          ColoredBox(color: context.colors.tile, child: const SheetEdge(height: 26)),
          Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 720),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 20,
                  children: [
                    if (!soldHere && area != null)
                      Notice(
                        tone: NoticeTone.warning,
                        icon: Icons.location_off_outlined,
                        title: 'Not sold in ${area.area} (${area.pincode})',
                        message: 'To order it, choose another delivery location.',
                        child: const Padding(
                          padding: EdgeInsets.only(top: 6),
                          child: OutlinedButton(
                            onPressed: Go.location,
                            child: Text('Change location'),
                          ),
                        ),
                      ),
                    ProductSummary(product: product, variant: variant, category: category),
                    if (product.variants.length > 1)
                      SizeChoice(
                        variants: product.variants,
                        selected: variant,
                        onPick: controller.pick,
                      ),
                    const TrustMarkers(),
                    ProductFacts(product: product, variant: variant, category: category),
                  ],
                ),
              ),
            ),
          ),
          if (category != null)
            ProductRow(
              category: category,
              products: controller.rows.of(category.slug),
              title: 'More from ${category.name}',
              exclude: product.id,
            ),
        ],
      );
    });
  }
}

/// The price and the Add button, always in reach of the thumb.
class _AddBar extends StatelessWidget {
  const _AddBar(this.controller, this.product);
  final ProductController controller;
  final Product product;

  @override
  Widget build(BuildContext context) => Obx(() {
    final variant = controller.variantOf(product);
    if (variant == null) return const SizedBox.shrink();
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
      decoration: BoxDecoration(
        color: c.card,
        border: Border(top: BorderSide(color: c.border)),
      ),
      child: Row(
        spacing: 14,
        children: [
          Expanded(
            flex: 2,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 4,
              children: [
                Text(
                  variant.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                PriceTag(price: variant.price, mrp: variant.mrp),
              ],
            ),
          ),
          Expanded(
            flex: 3,
            child: AddButton(product: product, variant: variant, large: true),
          ),
        ],
      ),
    );
  });
}

class _Skeleton extends StatelessWidget {
  const _Skeleton();

  @override
  Widget build(BuildContext context) => ListView(
    physics: const NeverScrollableScrollPhysics(),
    children: [
      Container(height: ProductGallery.height(context), color: context.colors.tile),
      ColoredBox(color: context.colors.tile, child: const SheetEdge(height: 26)),
      const Padding(
        padding: EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 14,
          children: [
            Skeleton(width: 90, height: 14),
            Skeleton(width: 240, height: 26),
            Skeleton(width: 120, height: 42),
            Skeleton(height: 90, radius: 16),
          ],
        ),
      ),
    ],
  );
}
