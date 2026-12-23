import 'dart:async';
import 'dart:math';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import 'store.dart';

/// One line of the cart. The name, picture and prices are what the customer saw when adding it, so
/// the cart shows at once; the real ones come from POST /cart/quote.
class CartItem {
  const CartItem({
    required this.productId,
    required this.variantId,
    required this.slug,
    required this.name,
    required this.variantLabel,
    required this.price,
    required this.mrp,
    required this.image,
    this.qty = 1,
  });

  CartItem.of(Product product, Variant variant, {this.qty = 1})
    : productId = product.id,
      variantId = variant.id,
      slug = product.slug,
      name = product.name,
      variantLabel = variant.label,
      price = variant.price,
      mrp = variant.mrp,
      image = product.images.firstOrNull?.sm;

  factory CartItem.fromJson(Map<String, dynamic> json) => CartItem(
    productId: json['productId'] as String,
    variantId: json['variantId'] as String,
    slug: json['slug'] as String,
    name: json['name'] as String,
    variantLabel: json['variantLabel'] as String,
    price: json['price'] as int,
    mrp: json['mrp'] as int,
    image: json['image'] as String?,
    qty: json['qty'] as int,
  );

  final String productId, variantId, slug, name, variantLabel;
  final int price, mrp, qty;
  final String? image;

  CartItem copyWith({int? qty, int? price, int? mrp}) => CartItem(
    productId: productId,
    variantId: variantId,
    slug: slug,
    name: name,
    variantLabel: variantLabel,
    image: image,
    price: price ?? this.price,
    mrp: mrp ?? this.mrp,
    qty: qty ?? this.qty,
  );

  Map<String, dynamic> toJson() => {
    'productId': productId,
    'variantId': variantId,
    'slug': slug,
    'name': name,
    'variantLabel': variantLabel,
    'price': price,
    'mrp': mrp,
    'image': image,
    'qty': qty,
  };

  CartItemInput get input => CartItemInput(productId: productId, variantId: variantId, qty: qty);
}

/// The cart, kept on this phone until the order is placed. Read it inside Obx.
class Cart extends GetxService {
  Cart(this._store);

  static Cart get to => Get.find();
  static const maxQty = 50;
  static const _key = 'cart';

  final Store _store;
  final items = <CartItem>[].obs;

  @override
  void onInit() {
    super.onInit();
    final saved = _store.read(
      _key,
      (json) => [
        for (final item in json as List<dynamic>) CartItem.fromJson(item as Map<String, dynamic>),
      ],
    );
    items.assignAll([...?saved?.where((item) => item.qty > 0)]);
  }

  /// Units in the cart.
  int get count => items.fold(0, (sum, item) => sum + item.qty);

  /// What they cost in paise, at the last prices this phone got.
  int get total => items.fold(0, (sum, item) => sum + item.price * item.qty);

  int qtyOf(String? variantId) =>
      items.firstWhereOrNull((item) => item.variantId == variantId)?.qty ?? 0;

  void add(CartItem item) {
    final at = items.indexWhere((i) => i.variantId == item.variantId);
    if (at < 0) {
      items.add(item);
    } else {
      items[at] = item.copyWith(qty: min(maxQty, items[at].qty + item.qty));
    }
    _save();
  }

  /// Sets the quantity of a line; 0 removes it.
  void setQty(String variantId, int qty) {
    final at = items.indexWhere((i) => i.variantId == variantId);
    if (at < 0) return;
    if (qty <= 0) {
      items.removeAt(at);
    } else {
      items[at] = items[at].copyWith(qty: min(maxQty, qty));
    }
    _save();
  }

  void remove(String variantId) => setQty(variantId, 0);

  /// Saves the prices the API has now. Returns true if any price was different.
  bool updatePrices(Iterable<CartLine> lines) {
    final latest = {
      // A line that's no longer sold can come back with a price of 0.
      for (final line in lines)
        if (line.problem != CartLineProblem.unavailable) line.variantId: line,
    };
    var priceChanged = false;
    var changed = false;
    final next = [
      for (final item in items)
        if (latest[item.variantId] case final line?
            when line.price != item.price || line.mrp != item.mrp)
          () {
            changed = true;
            priceChanged = priceChanged || line.price != item.price;
            return item.copyWith(price: line.price, mrp: line.mrp);
          }()
        else
          item,
    ];
    if (changed) {
      _replace(next);
    }
    return priceChanged;
  }

  /// Takes out what was ordered. Anything added while the order was being sent stays.
  void removeOrdered(Iterable<CartItemInput> ordered) {
    final taken = {for (final o in ordered) o.variantId: o.qty};
    _replace([
      for (final item in items)
        if (item.qty > (taken[item.variantId] ?? 0))
          item.copyWith(qty: item.qty - (taken[item.variantId] ?? 0)),
    ]);
  }

  /// Changes the whole list in one step. `assignAll` empties it first, and whoever follows the cart
  /// would see it empty for a moment.
  void _replace(List<CartItem> next) {
    items.value = next;
    _save();
  }

  void _save() => unawaited(_store.write(_key, [for (final item in items) item.toJson()]));
}
