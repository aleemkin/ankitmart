import 'dart:async';

import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../../core/api/resource.dart';
import '../../../../core/state/delivery_location.dart';
import '../../../../core/state/watches.dart';
import '../../../../core/text/format.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/scoped.dart';
import '../../../../core/widgets/shop_bar.dart';
import '../../../../core/widgets/states.dart';
import '../../../../go.dart';
import '../../cart/cart_bar.dart';
import '../../layout/shop_shell.dart';
import '../catalog_data.dart';
import '../product_grid.dart';
import 'category_switcher.dart';

/// Which category is open, and its products in the customer's area.
class CategoryController extends GetxController with Watches {
  CategoryController(String slug) : slug = slug.obs;

  final RxString slug;
  final feed = ProductFeed();

  @override
  void onInit() {
    super.onInit();
    Categories.to.ensure();
    unawaited(feed.show(category: slug.value));
    watch(ever(slug, (slug) => feed.show(category: slug)));
    watch(ever(DeliveryLocation.to.area, (_) => feed.show()));
    watch(ever(AppResume.to.count, (_) => feed.refresh()));
  }

  @override
  void onClose() {
    feed.clear();
    super.onClose();
  }
}

/// A category: its products, with the other categories one tap away above them.
class CategoryPage extends StatelessWidget {
  const CategoryPage({super.key, required this.slug, required this.name});
  final String slug;
  final String name;

  @override
  Widget build(BuildContext context) => Scoped(
    create: () => CategoryController(slug),
    builder: (context, controller) => Scaffold(
      appBar: ShopBar(
        title: Obx(() {
          final current = controller.slug.value;
          final total = controller.feed.total.value;
          final title = Categories.to.bySlug(current)?.name ?? (current == slug ? name : '');
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, maxLines: 1, overflow: TextOverflow.ellipsis),
              if (total != null)
                Text(
                  plural(total, 'item'),
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w500,
                    letterSpacing: 0,
                    color: context.colors.onHeader,
                  ),
                ),
            ],
          );
        }),
        actions: [
          IconButton(
            tooltip: 'Search products',
            onPressed: Go.search,
            icon: const Icon(Icons.search_rounded),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: Column(
        children: [
          CategorySwitcher(slug: controller.slug),
          Expanded(child: Obx(() => _body(controller, controller.slug.value))),
        ],
      ),
      bottomNavigationBar: const SafeArea(top: false, child: CartBar()),
    ),
  );

  Widget _body(CategoryController controller, String slug) {
    if (Categories.to.all.data.value != null && Categories.to.bySlug(slug) == null) {
      return EmptyState(
        lottie: 'empty-box',
        title: "This category isn't available",
        message: 'It may have been removed. Try another one.',
        action: 'See all categories',
        onAction: () => Go.shop(tab: ShopTab.categories),
      );
    }
    final pages = controller.feed.pages;
    return ResourceView(
      resource: pages.first,
      skeleton: const ProductGridSkeleton(),
      builder: (context, products) => products.isEmpty
          ? const EmptyState(
              lottie: 'empty-box',
              title: 'Nothing in this category for your area',
              message: 'Try another category, or change your delivery location.',
              action: 'Change location',
              onAction: Go.location,
            )
          : CustomScrollView(
              // Another category starts from its top.
              key: ValueKey(slug),
              physics: const AlwaysScrollableScrollPhysics(),
              slivers: [
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                  sliver: ProductSliverGrid(products),
                ),
                LoadMoreSliver(pages),
              ],
            ),
    );
  }
}
