import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart' show Product;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../../core/api/resource.dart';
import '../../../../core/state/delivery_location.dart';
import '../../../../core/state/store.dart';
import '../../../../core/state/watches.dart';
import '../../../../core/text/format.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/scoped.dart';
import '../../../../core/widgets/shop_bar.dart';
import '../../../../core/widgets/states.dart';
import '../../cart/cart_bar.dart';
import '../catalog_data.dart';
import '../product_grid.dart';
import '../product_list_tile.dart';
import 'search_start.dart';

/// The search as it's typed: waits for a pause before asking, and keeps the last searches.
class ProductSearchController extends GetxController with Watches {
  static const _key = 'recent_searches';
  static const _maxRecent = 8;
  static const maxLength = 60;

  final field = TextEditingController();
  final typed = ''.obs;

  /// What the results are for. Empty before anything is typed.
  final query = ''.obs;
  final recent = <String>[].obs;
  final feed = ProductFeed();

  @override
  void onInit() {
    super.onInit();
    Categories.to.ensure();
    recent.assignAll([
      ...?Get.find<Store>().read(_key, (json) => (json as List<dynamic>).cast<String>().toList()),
    ]);
    watch(debounce(typed, search, time: const Duration(milliseconds: 350)));
    watch(
      ever(DeliveryLocation.to.area, (_) {
        if (query.isNotEmpty) feed.show();
      }),
    );
    watch(ever(AppResume.to.count, (_) => feed.refresh()));
  }

  void search(String text) {
    if (isClosed) return;
    final next = text.trim();
    if (next == query.value) return;
    query.value = next;
    if (next.isEmpty) {
      feed.clear();
    } else {
      unawaited(feed.show(query: next));
    }
  }

  /// Empty again: at once, without waiting for the pause.
  void type(String text) {
    typed.value = text;
    if (text.trim().isEmpty) search('');
  }

  /// Fills in a whole search, such as a recent one, and starts it at once.
  void use(String text) {
    field.text = text;
    typed.value = text;
    search(text);
    remember();
  }

  /// Keeps the search once it turned out to be a real one: sent, or a result was opened.
  void remember() {
    final text = query.value;
    if (text.isEmpty) return;
    recent.assignAll(
      [
        text,
        ...recent.where((other) => other.toLowerCase() != text.toLowerCase()),
      ].take(_maxRecent),
    );
    _save();
  }

  void forget(String text) {
    recent.remove(text);
    _save();
  }

  void forgetAll() {
    recent.clear();
    _save();
  }

  void _save() => unawaited(Get.find<Store>().write(_key, recent.isEmpty ? null : [...recent]));

  @override
  void onClose() {
    feed.clear();
    field.dispose();
    super.onClose();
  }
}

/// Finds products by name while the customer types.
class SearchPage extends StatelessWidget {
  const SearchPage({super.key});

  @override
  Widget build(BuildContext context) => Scoped(
    create: ProductSearchController.new,
    builder: (context, controller) => Scaffold(
      appBar: ShopBar(
        titleSpacing: 0,
        height: 62,
        title: Padding(padding: const EdgeInsets.only(right: 16), child: _Field(controller)),
      ),
      body: Obx(() => controller.query.isEmpty ? SearchStart(controller) : _Results(controller)),
      bottomNavigationBar: const SafeArea(top: false, child: CartBar()),
    ),
  );
}

class _Field extends StatelessWidget {
  const _Field(this.controller);
  final ProductSearchController controller;

  static const _frame = OutlineInputBorder(
    borderRadius: BorderRadius.all(Radius.circular(15)),
    borderSide: BorderSide.none,
  );

  @override
  Widget build(BuildContext context) => TextField(
    controller: controller.field,
    autofocus: true,
    textInputAction: TextInputAction.search,
    inputFormatters: [LengthLimitingTextInputFormatter(ProductSearchController.maxLength)],
    onChanged: controller.type,
    onSubmitted: (text) {
      if (text.trim().isNotEmpty) controller.use(text.trim());
    },
    style: const TextStyle(fontSize: 16),
    decoration: InputDecoration(
      hintText: 'Search for rice, milk, soap…',
      hintStyle: TextStyle(color: context.colors.ink3),
      // On the coloured bar the white field needs no frame.
      border: _frame,
      enabledBorder: _frame,
      focusedBorder: _frame,
      prefixIcon: Icon(Icons.search_rounded, color: context.colors.primary),
      suffixIcon: Obx(
        () => controller.typed.isEmpty
            ? const SizedBox.shrink()
            : IconButton(
                tooltip: 'Clear the search',
                icon: const Icon(Icons.close_rounded),
                onPressed: () {
                  controller.field.clear();
                  controller.type('');
                },
              ),
      ),
    ),
  );
}

class _Results extends StatelessWidget {
  const _Results(this.controller);
  final ProductSearchController controller;

  PagedResource<Product> get pages => controller.feed.pages;

  @override
  Widget build(BuildContext context) => ResourceView(
    resource: pages.first,
    skeleton: const _Skeleton(),
    builder: (context, products) =>
        products.isEmpty ? NoResults(controller.query.value) : _list(context, products),
  );

  Widget _list(BuildContext context, List<Product> products) => CustomScrollView(
    key: ValueKey(controller.query.value),
    physics: const AlwaysScrollableScrollPhysics(),
    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
    slivers: [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
        sliver: SliverToBoxAdapter(
          child: Obx(
            () => Text(
              '${plural(controller.feed.total.value ?? products.length, 'result')}'
              ' for “${controller.query.value}”',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ),
      ),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverLayoutBuilder(
          builder: (context, constraints) => SliverGrid.builder(
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: constraints.crossAxisExtent >= 700 ? 2 : 1,
              crossAxisSpacing: 24,
              mainAxisSpacing: 18,
              mainAxisExtent: ProductListTile.extent(context),
            ),
            itemCount: products.length,
            itemBuilder: (_, index) => ProductListTile(
              key: ValueKey(products[index].id),
              product: products[index],
              onOpen: controller.remember,
            ),
          ),
        ),
      ),
      LoadMoreSliver(pages),
    ],
  );
}

class _Skeleton extends StatelessWidget {
  const _Skeleton();

  @override
  Widget build(BuildContext context) => ListView.separated(
    physics: const NeverScrollableScrollPhysics(),
    padding: const EdgeInsets.fromLTRB(16, 32, 16, 16),
    itemCount: 6,
    separatorBuilder: (_, _) => const SizedBox(height: 32),
    itemBuilder: (_, _) => const ProductListTileSkeleton(),
  );
}
