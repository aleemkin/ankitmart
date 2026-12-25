import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/delivery_location.dart';

/// The shop's categories, shared by every page that lists them, so they're loaded once.
class Categories extends GetxService {
  static Categories get to => Get.isRegistered<Categories>()
      ? Get.find<Categories>()
      : Get.put(Categories(), permanent: true);

  final all = Resource<List<Category>>(
    () async => (await call(shopApi.catalog.categoriesGet)).items,
  );

  @override
  void onInit() {
    super.onInit();
    ever(AppResume.to.count, (_) => all.load());
  }

  /// Loads them for a page that's opening, unless they're here already.
  void ensure() {
    if (all.data.value == null && !all.loading.value) unawaited(all.load());
  }

  Category? bySlug(String slug) => all.data.value?.firstWhereOrNull((c) => c.slug == slug);
  Category? byId(String? id) => all.data.value?.firstWhereOrNull((c) => c.id == id);
}

/// One category's first products, for the rows people swipe through. Each is loaded when it's first
/// asked for, and kept so that scrolling back up doesn't load it again.
class CategoryRows {
  final _rows = <String, Resource<List<Product>>>{};

  Resource<List<Product>> of(String slug) => _rows.putIfAbsent(slug, () {
    final row = Resource<List<Product>>(() async {
      final pincode = DeliveryLocation.to.pincode;
      return (await call(() => shopApi.catalog.productsGet(category: slug, pincode: pincode)))
          .items;
    });
    unawaited(row.load());
    return row;
  });

  /// The delivery location changed: what was loaded belongs to the old area.
  void clear() {
    for (final row in _rows.values) {
      row.reset();
    }
    _rows.clear();
  }

  Future<void> reload() => Future.wait([for (final row in _rows.values) row.load()]);
}

/// The products of a category or a search in the customer's area, 20 at a time.
class ProductFeed {
  ProductFeed({this._category, this._query});

  String? _category, _query;

  /// Goes up with every new list, so an answer for an earlier one is recognised.
  int _version = 0;
  int _pagesLoaded = 0;

  /// How many there are in all, or null while that isn't known.
  final total = RxnInt();
  late final pages = PagedResource<Product>(_fetch);

  Future<ProductPage> _get(int page) {
    final pincode = DeliveryLocation.to.pincode;
    return call(
      () =>
          shopApi.catalog.productsGet(page: page, category: _category, q: _query, pincode: pincode),
    );
  }

  Future<(List<Product>, bool)> _fetch(int page) async {
    final version = _version;
    final result = await _get(page);
    // Ignored by the resource, whichever page it was: another list was asked for since.
    if (version != _version) throw ApiProblem.failed;
    _pagesLoaded = page;
    total.value = result.total;
    return (result.items, result.hasMore);
  }

  /// Shows another category or search, or the same one for another area. The old products go first,
  /// so they never stand under the new name.
  Future<void> show({String? category, String? query}) {
    _category = category ?? _category;
    _query = query ?? _query;
    clear();
    return pages.load();
  }

  void clear() {
    _version++;
    total.value = null;
    pages.first.reset();
    pages.hasMore.value = false;
    pages.moreProblem.value = null;
  }

  /// Gets fresh prices and stock for every page on screen, without losing the customer's place.
  Future<void> refresh() async {
    final before = pages.first.data.value;
    if (before == null) {
      if (pages.first.problem.value != null) await pages.load();
      return;
    }
    final version = _version;
    try {
      final fresh = await Future.wait([for (var i = 1; i <= _pagesLoaded; i++) _get(i)]);
      // More was loaded, or another list opened, meanwhile.
      if (version != _version || !identical(before, pages.first.data.value)) return;
      total.value = fresh.last.total;
      pages.hasMore.value = fresh.last.hasMore;
      pages.moreProblem.value = null;
      pages.first.set([for (final page in fresh) ...page.items]);
    } on ApiProblem {
      // What's on screen stays; the cart checks prices and stock again anyway.
    }
  }
}
