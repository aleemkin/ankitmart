import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api/resource.dart';
import '../../../core/theme/app_colors.dart';
import '../../../go.dart';
import 'card_parts.dart';
import 'product_card.dart';

/// One category's products in a row to swipe through, with a link to see them all. The product page
/// uses it for "More from …", leaving out the product being shown.
class ProductRow extends StatelessWidget {
  const ProductRow({
    super.key,
    required this.category,
    required this.products,
    this.title,
    this.exclude,
  });

  final Category category;
  final Resource<List<Product>> products;
  final String? title;

  /// The id of a product to leave out.
  final String? exclude;

  static const _shown = 12;

  @override
  Widget build(BuildContext context) => Obx(() {
    final all = products.data.value;
    final problem = products.problem.value;
    final items = [...?all?.where((product) => product.id != exclude).take(_shown)];
    if (all != null && items.isEmpty) return const SizedBox.shrink();
    final width = 118 * textFactor(context);
    void seeAll() => Go.category(category.slug, category.name);

    return Padding(
      padding: const EdgeInsets.only(top: 2),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(left: 16, right: 4),
            child: Row(
              children: [
                Expanded(
                  child: Semantics(
                    header: true,
                    child: Text(
                      title ?? category.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ),
                ),
                TextButton(
                  onPressed: seeAll,
                  child: Text('See all', semanticsLabel: 'See all ${category.name}'),
                ),
              ],
            ),
          ),
          if (all == null && problem != null && !products.loading.value)
            _Failed(onRetry: products.load)
          else
            SizedBox(
              height: ProductCard.extent(context, width),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: all == null ? 5 : items.length,
                separatorBuilder: (_, _) => const SizedBox(width: 10),
                itemBuilder: (_, index) => SizedBox(
                  width: width,
                  child: all == null
                      ? const ProductCardSkeleton()
                      : ProductCard(key: ValueKey(items[index].id), product: items[index]),
                ),
              ),
            ),
        ],
      ),
    );
  });
}

class _Failed extends StatelessWidget {
  const _Failed({required this.onRetry});
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
    child: Row(
      spacing: 12,
      children: [
        Expanded(
          child: Text(
            "Couldn't load these products.",
            style: TextStyle(color: context.colors.ink2),
          ),
        ),
        OutlinedButton(onPressed: onRetry, child: const Text('Try again')),
      ],
    ),
  );
}
