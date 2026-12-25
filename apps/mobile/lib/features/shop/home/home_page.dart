import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart' as api;
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/api.dart';
import '../../../core/delivery_location.dart';
import '../../../core/resource.dart';
import '../../../core/shop.dart';
import '../../../core/theme/festive_art.dart';
import '../../../core/theme/look_controller.dart';
import '../../../core/widgets/scoped.dart';
import '../../../core/widgets/states.dart';
import '../catalog/catalog_data.dart';
import '../catalog/category_tiles.dart';
import '../catalog/product_row.dart';
import '../../../core/watches.dart';
import 'banner_carousel.dart';
import 'home_header.dart';
import 'shop_terms.dart';

/// What the home page shows, for the area the customer wants delivery in.
class HomeController extends GetxController with Watches {
  final banners = Resource<List<api.Banner>>(
    () async =>
        (await call(shopApi.catalog.bannersGet)).items.where((b) => b.image != null).toList(),
  );
  final rows = CategoryRows();

  @override
  void onInit() {
    super.onInit();
    Categories.to.ensure();
    unawaited(banners.load());
    watch(ever(DeliveryLocation.to.area, (_) => rows.clear()));
    watch(
      ever(AppResume.to.count, (_) {
        unawaited(banners.load());
        unawaited(rows.reload());
      }),
    );
  }

  Future<void> reload() => Future.wait([
    banners.load(),
    Categories.to.all.load(),
    Shop.to.settings.load(),
    rows.reload(),
  ]);
}

/// Home: the banners, the shop's terms, the categories, then a row of products per category.
class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) => Scoped(
    create: HomeController.new,
    builder: (context, controller) => Scaffold(
      body: Obx(() {
        final header = HomeHeader(
          inset: MediaQuery.paddingOf(context).top,
          text: MediaQuery.textScalerOf(context),
          look: LookController.to.look.value,
        );
        return RefreshIndicator(
          edgeOffset: header.maxExtent,
          onRefresh: controller.reload,
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverPersistentHeader(pinned: true, delegate: header),
              const SliverToBoxAdapter(child: _ClosedNotice()),
              SliverToBoxAdapter(child: _Banners(controller.banners)),
              const SliverToBoxAdapter(child: ShopTerms()),
              const SliverToBoxAdapter(child: FestiveDivider()),
              const _CategoriesSection(),
              _Rows(controller),
              SliverToBoxAdapter(
                child: SizedBox(height: 24 + MediaQuery.paddingOf(context).bottom),
              ),
            ],
          ),
        );
      }),
    ),
  );
}

/// Shown first, so nobody fills a cart without knowing orders are paused.
class _ClosedNotice extends StatelessWidget {
  const _ClosedNotice();

  @override
  Widget build(BuildContext context) => Obx(
    () => Shop.to.storeClosed
        ? const Padding(
            padding: EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: Notice(
              tone: NoticeTone.warning,
              icon: Icons.storefront_outlined,
              message:
                  "The shop is closed right now, so we can't take orders, even for tomorrow. You "
                  'can still browse and fill your cart.',
            ),
          )
        : const SizedBox.shrink(),
  );
}

/// Without banners there's nothing, rather than an empty frame. The page works without them, so if
/// they don't load it doesn't bother anyone with that.
class _Banners extends StatelessWidget {
  const _Banners(this.banners);
  final Resource<List<api.Banner>> banners;

  @override
  Widget build(BuildContext context) => Obx(() {
    final items = banners.data.value;
    if (items == null) {
      return banners.loading.value
          ? const Padding(
              padding: EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: AspectRatio(aspectRatio: 2, child: Skeleton(radius: 20)),
            )
          : const SizedBox.shrink();
    }
    return items.isEmpty
        ? const SizedBox.shrink()
        : Padding(
            padding: const EdgeInsets.only(top: 16),
            child: BannerCarousel(key: ValueKey(items.length), banners: items),
          );
  });
}

class _CategoriesSection extends StatelessWidget {
  const _CategoriesSection();

  @override
  Widget build(BuildContext context) => Obx(() {
    final all = Categories.to.all;
    final categories = all.data.value;
    final problem = all.problem.value;
    if (categories == null && problem != null && !all.loading.value) {
      return SliverToBoxAdapter(
        // In the middle of the page, so it needs no room for the bar at the bottom.
        child: MediaQuery.removePadding(
          context: context,
          removeBottom: true,
          child: ErrorState(message: problem.message, onRetry: all.load),
        ),
      );
    }
    if (categories != null && categories.isEmpty) return const SliverToBoxAdapter();
    return SliverMainAxisGroup(
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 22, 16, 12),
            child: Semantics(
              header: true,
              child: Text('Shop by category', style: Theme.of(context).textTheme.titleLarge),
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          sliver: CategorySliverGrid(categories),
        ),
      ],
    );
  });
}

/// The product rows. The list builds a row only when it comes near the screen, and that's when its
/// products are asked for.
class _Rows extends StatelessWidget {
  const _Rows(this.controller);
  final HomeController controller;

  @override
  Widget build(BuildContext context) => Obx(() {
    final pincode = DeliveryLocation.to.pincode;
    final categories = Categories.to.all.data.value ?? const <api.Category>[];
    return SliverPadding(
      padding: const EdgeInsets.only(top: 4),
      sliver: SliverList.builder(
        itemCount: categories.length,
        itemBuilder: (_, index) => ProductRow(
          // Another area has its own rows.
          key: ValueKey('$pincode ${categories[index].id}'),
          category: categories[index],
          products: controller.rows.of(categories[index].slug),
        ),
      ),
    );
  });
}
