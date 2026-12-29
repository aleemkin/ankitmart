import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../../core/api/api.dart';
import '../../../../core/api/resource.dart';
import '../../../../core/state/cart.dart';
import '../../../../core/state/delivery_location.dart';
import '../../../../core/state/watches.dart';
import '../catalog_data.dart';

/// What the shop answered: no product when it doesn't exist (any more), and whether it's sold where
/// the customer wants delivery.
typedef ProductAnswer = ({Product? product, bool soldHere});

/// One product, for the area the customer wants delivery in.
class ProductController extends GetxController with Watches {
  ProductController(this.slug, String? variantId) : _picked = RxnString(variantId);
  final String slug;

  late final answer = Resource<ProductAnswer>(_fetch);
  final rows = CategoryRows();
  final RxnString _picked;

  @override
  void onInit() {
    super.onInit();
    Categories.to.ensure();
    unawaited(answer.load());
    watch(
      ever(DeliveryLocation.to.code, (_) {
        rows.clear();
        answer.reset();
        unawaited(answer.load());
      }),
    );
    watch(
      ever(AppResume.to.count, (_) {
        unawaited(answer.load());
        unawaited(rows.reload());
      }),
    );
  }

  Future<ProductAnswer> _fetch() async {
    final pincode = DeliveryLocation.to.pincode;
    final here = await _find(pincode);
    if (here != null || pincode == null) return (product: here, soldHere: true);
    // Perhaps it's only sold in other areas: better to say that than "not available".
    return (product: await _find(null), soldHere: false);
  }

  Future<Product?> _find(String? pincode) async {
    try {
      return await call(() => shopApi.catalog.productsSlugGet(slug: slug, pincode: pincode));
    } on ApiProblem catch (problem) {
      // 400: the link is mistyped, so no product can have it.
      if (problem.status == 404 || problem.status == 400) return null;
      rethrow;
    }
  }

  void pick(Variant variant) => _picked.value = variant.id;

  /// The size to show: the picked one, else one in the cart, else the first in stock.
  Variant? variantOf(Product product) {
    final id = _picked.value ??= _first(product)?.id;
    return product.variants.firstWhereOrNull((v) => v.id == id) ?? _first(product);
  }

  Variant? _first(Product product) =>
      product.variants.firstWhereOrNull((v) => Cart.to.qtyOf(v.id) > 0) ??
      product.variants.firstWhereOrNull((v) => v.stock > 0) ??
      product.variants.firstOrNull;
}
