import 'dart:math';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/resource.dart';
import '../../../core/theme/app_colors.dart';
import 'card_parts.dart';
import 'product_card.dart';

/// Three compact cards a row on phones (two with large text), and as many as fit on wider screens,
/// all equally tall.
SliverGridDelegate productGrid(BuildContext context, double width) {
  const gap = 10.0;
  final least = 102 * textFactor(context);
  final columns = max(2, (width + gap) ~/ (least + gap));
  return SliverGridDelegateWithFixedCrossAxisCount(
    crossAxisCount: columns,
    crossAxisSpacing: gap,
    mainAxisExtent: ProductCard.extent(context, (width - gap * (columns - 1)) / columns),
  );
}

/// The cards of a category, inside a CustomScrollView.
class ProductSliverGrid extends StatelessWidget {
  const ProductSliverGrid(this.products, {super.key});
  final List<Product> products;

  @override
  Widget build(BuildContext context) => SliverLayoutBuilder(
    builder: (context, constraints) => SliverGrid.builder(
      gridDelegate: productGrid(context, constraints.crossAxisExtent),
      itemCount: products.length,
      itemBuilder: (_, index) =>
          ProductCard(key: ValueKey(products[index].id), product: products[index]),
    ),
  );
}

class ProductGridSkeleton extends StatelessWidget {
  const ProductGridSkeleton({super.key});

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) => GridView.builder(
      physics: const NeverScrollableScrollPhysics(),
      padding: const EdgeInsets.all(16),
      gridDelegate: productGrid(context, constraints.maxWidth - 32),
      itemCount: 12,
      itemBuilder: (_, _) => const ProductCardSkeleton(),
    ),
  );
}

/// The end of a long list: loads the next page as soon as it comes near the screen. If that fails
/// it waits for a tap, instead of trying over and over.
class LoadMoreSliver extends StatelessWidget {
  const LoadMoreSliver(this.pages, {super.key});
  final PagedResource<Object?> pages;

  @override
  Widget build(BuildContext context) => SliverList.builder(
    // A list builds its child only when it's near the screen.
    itemCount: 1,
    itemBuilder: (context, _) => Obx(() {
      final more = pages.hasMore.value;
      final busy = pages.loadingMore.value || pages.first.loading.value;
      final problem = pages.moreProblem.value;
      if (problem != null) {
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: Column(
            spacing: 10,
            children: [
              Text(
                problem.message,
                textAlign: TextAlign.center,
                style: TextStyle(color: context.colors.ink2),
              ),
              OutlinedButton(onPressed: pages.loadMore, child: const Text('Try again')),
            ],
          ),
        );
      }
      if (!more) return const SizedBox(height: 8);
      if (!busy) WidgetsBinding.instance.addPostFrameCallback((_) => pages.loadMore());
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 24),
        child: Center(
          child: SizedBox.square(dimension: 24, child: CircularProgressIndicator(strokeWidth: 2.5)),
        ),
      );
    }),
  );
}
