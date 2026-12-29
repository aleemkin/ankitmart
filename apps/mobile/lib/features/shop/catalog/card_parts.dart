import 'dart:async';
import 'dart:math';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/state/cart.dart';
import '../../../core/theme/app_colors.dart';
import '../../../go.dart';
import 'price_tag.dart';
import 'size_sheet.dart';
import 'unit_price.dart';

/// How many times larger the phone shows ordinary text. Not `scale(100) / 100`: Android enlarges
/// text that is big already less, or not at all.
double textFactor(BuildContext context) => MediaQuery.textScalerOf(context).scale(14) / 14;

/// Which size a card shows: the one the customer picked, else one that's in the cart, else the
/// first in stock.
mixin ChosenSize<W extends StatefulWidget> on State<W> {
  late String? _id =
      (product.variants.where((v) => Cart.to.qtyOf(v.id) > 0).firstOrNull ??
              product.variants.where((v) => v.stock > 0).firstOrNull ??
              product.variants.firstOrNull)
          ?.id;

  Product get product;

  Variant? get variant =>
      product.variants.where((v) => v.id == _id).firstOrNull ?? product.variants.firstOrNull;

  Future<void> pickSize() async {
    final picked = await showSizes(context, product);
    if (!mounted) return;
    // Closed after adding another size: the card shows the one that's in the cart.
    final next =
        picked ??
        (Cart.to.qtyOf(_id) > 0
            ? null
            : product.variants.where((v) => Cart.to.qtyOf(v.id) > 0).firstOrNull);
    if (next != null) setState(() => _id = next.id);
  }
}

/// Makes a whole card open its product. The buttons on it still work by themselves.
class ProductLink extends StatelessWidget {
  const ProductLink({
    super.key,
    required this.product,
    required this.variant,
    required this.child,
    this.onPressed,
    this.onOpen,
  });

  final Product product;
  final Variant variant;
  final Widget child;
  final ValueChanged<bool>? onPressed;

  /// Also called when the product is opened.
  final VoidCallback? onOpen;

  void _open() {
    onOpen?.call();
    unawaited(Go.product(product.slug, variant.id));
  }

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    explicitChildNodes: true,
    button: true,
    label: [
      product.name,
      variant.label,
      priceLabel(variant.price, variant.mrp),
      ?lowStockText(variant.stock),
    ].join(', '),
    onTap: _open,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      excludeFromSemantics: true,
      onTap: _open,
      onTapDown: onPressed == null ? null : (_) => onPressed!(true),
      onTapUp: onPressed == null ? null : (_) => onPressed!(false),
      onTapCancel: onPressed == null ? null : () => onPressed!(false),
      child: child,
    ),
  );
}

class ProductName extends StatelessWidget {
  const ProductName(this.name, {super.key});
  final String name;

  /// Room for its two lines.
  static double height(BuildContext context) =>
      (MediaQuery.textScalerOf(context).scale(12.5) * 1.25).ceil() * 2;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Text(
      name,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(
        fontSize: 12.5,
        height: 1.25,
        fontWeight: FontWeight.w600,
        color: context.colors.ink,
      ),
    ),
  );
}

/// The size and what it costs per unit. With several sizes, a pill that opens them all.
class SizeLine extends StatelessWidget {
  const SizeLine({super.key, required this.product, required this.variant, required this.onPick});
  final Product product;
  final Variant variant;
  final VoidCallback onPick;

  /// High enough to tap the pill, whose drawing is smaller.
  static double height(BuildContext context) =>
      max(34, MediaQuery.textScalerOf(context).scale(11.5) * 1.3 + 17);

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final style = TextStyle(fontSize: 11.5, height: 1.3, color: c.ink3);
    final unit = unitPrice(variant.label, variant.price);
    final several = product.variants.length > 1;
    Widget label = Text(
      variant.label,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: several ? style.copyWith(color: c.ink, fontWeight: FontWeight.w600) : style,
    );
    if (several) label = _Pill(label: label);
    // Sizes with a unit price are short, so they shrink rather than hide a digit.
    final line = unit == null
        ? label
        : FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                label,
                Text(several ? '  $unit' : '  ·  $unit', style: style),
              ],
            ),
          );
    if (!several) {
      return ExcludeSemantics(
        child: Padding(padding: const EdgeInsets.only(top: 2), child: line),
      );
    }
    return Semantics(
      container: true,
      button: true,
      label: '${product.variants.length} sizes of ${product.name}',
      onTap: onPick,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onPick,
        child: SizedBox(
          height: height(context),
          child: Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Align(alignment: Alignment.topLeft, child: line),
          ),
        ),
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.label});
  final Widget label;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.fromLTRB(7, 2, 2, 2),
    decoration: BoxDecoration(
      color: context.colors.card,
      borderRadius: BorderRadius.circular(7),
      border: Border.all(color: context.colors.border),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Flexible(child: label),
        Icon(Icons.keyboard_arrow_down_rounded, size: 16, color: context.colors.ink2),
      ],
    ),
  );
}

/// "Only 3 left" while 1 to 5 are, otherwise null.
String? lowStockText(int stock) => stock > 0 && stock <= 5 ? 'Only $stock left' : null;

/// The low-stock note on a photo's corner.
class LowStock extends StatelessWidget {
  const LowStock(this.variant, {super.key});
  final Variant variant;

  @override
  Widget build(BuildContext context) {
    final text = lowStockText(variant.stock);
    if (text == null) return const SizedBox.shrink();
    return ExcludeSemantics(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        decoration: BoxDecoration(
          color: context.colors.offerSoft,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(
          text,
          style: TextStyle(
            fontSize: 10.5,
            height: 1.3,
            fontWeight: FontWeight.w700,
            color: context.colors.offer,
          ),
        ),
      ),
    );
  }
}
