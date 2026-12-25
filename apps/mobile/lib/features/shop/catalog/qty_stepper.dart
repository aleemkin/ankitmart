import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../core/state/cart.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/feedback.dart';

/// − 2 + for a size that's in the cart. Going below 1 removes it; [max] is the stock.
class QtyStepper extends StatelessWidget {
  const QtyStepper({
    super.key,
    required this.variantId,
    required this.name,
    this.max,
    this.large = false,
  });
  final String variantId, name;
  final int? max;
  final bool large;

  @override
  Widget build(BuildContext context) => large
      ? Container(
          height: 50,
          decoration: BoxDecoration(
            color: context.colors.primary,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Row(
            children: [
              _Step.less(variantId, name, width: 56),
              Expanded(child: Center(child: _Count(variantId, name, size: 17))),
              _Step.more(variantId, name, max, width: 56),
            ],
          ),
        )
      : CompactStepper(variantId: variantId, name: name, max: max, expanded: true);
}

/// The small control on cards: "Add", which opens to the left into − 2 +.
class CompactStepper extends StatelessWidget {
  const CompactStepper({
    super.key,
    required this.variantId,
    required this.name,
    required this.max,
    required this.expanded,
    this.onAdd,
  });

  final String variantId, name;
  final int? max;
  final bool expanded;
  final VoidCallback? onAdd;

  /// The box is drawn low in a taller area that can be tapped, so it can be small and still easy to
  /// hit.
  static const _box = EdgeInsets.only(top: 13, bottom: 2, left: 2, right: 2);

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final still = MediaQuery.disableAnimationsOf(context);
    final time = still ? Duration.zero : const Duration(milliseconds: 200);
    final inside = expanded
        ? Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              _Step.less(variantId, name, width: 33, box: _box, size: 17),
              Padding(
                padding: EdgeInsets.only(top: _box.top, bottom: _box.bottom),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minWidth: 18),
                  child: Center(widthFactor: 1, child: _Count(variantId, name, size: 13)),
                ),
              ),
              _Step.more(variantId, name, max, width: 33, box: _box, size: 17),
            ],
          )
        : _Add(name: name, onTap: onAdd ?? () {});
    return SizedBox(
      height: _Step.height,
      child: Stack(
        children: [
          Positioned.fill(
            top: _box.top,
            bottom: _box.bottom,
            left: _box.left,
            right: _box.right,
            child: AnimatedContainer(
              duration: time,
              decoration: BoxDecoration(
                color: expanded ? c.primary : c.card,
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: c.primary, width: 1.2),
              ),
            ),
          ),
          if (still)
            inside
          else
            AnimatedSize(
              duration: time,
              curve: Curves.easeOutCubic,
              alignment: Alignment.centerRight,
              child: inside,
            ),
        ],
      ),
    );
  }
}

class _Add extends StatelessWidget {
  const _Add({required this.name, required this.onTap});
  final String name;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    button: true,
    label: 'Add $name to cart',
    onTap: onTap,
    excludeSemantics: true,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: SizedBox(
        height: _Step.height,
        child: Padding(
          padding: CompactStepper._box + const EdgeInsets.symmetric(horizontal: 11),
          child: Center(
            widthFactor: 1,
            child: Text(
              'Add',
              textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.3),
              style: TextStyle(
                fontSize: 12.5,
                height: 1.2,
                fontWeight: FontWeight.w800,
                color: context.colors.primary,
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/// How many are in the cart.
class _Count extends StatelessWidget {
  const _Count(this.variantId, this.name, {this.size = 15});
  final String variantId, name;
  final double size;

  @override
  Widget build(BuildContext context) => Obx(() {
    final qty = Cart.to.qtyOf(variantId);
    return Semantics(
      liveRegion: true,
      label: '$qty $name in cart',
      excludeSemantics: true,
      child: Text(
        '$qty',
        textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.3),
        style: TextStyle(
          fontSize: size,
          fontWeight: FontWeight.w800,
          color: context.colors.onPrimary,
          fontFeatures: tabular,
        ),
      ),
    );
  });
}

/// One tappable half of a stepper.
class _Step extends StatelessWidget {
  const _Step({
    required this.icon,
    required this.label,
    required this.onTap,
    this.color,
    this.width = 44,
    this.box = EdgeInsets.zero,
    this.size = 21,
  });

  static Widget less(
    String variantId,
    String name, {
    double width = 44,
    EdgeInsets box = EdgeInsets.zero,
    double size = 21,
  }) => _Step(
    box: box,
    size: size,
    icon: Icons.remove_rounded,
    label: 'Remove one $name',
    width: width,
    onTap: () {
      unawaited(HapticFeedback.lightImpact());
      Cart.to.setQty(variantId, Cart.to.qtyOf(variantId) - 1);
    },
  );

  /// At the limit it looks switched off, but a tap still says why it can't go up.
  static Widget more(
    String variantId,
    String name,
    int? max, {
    double width = 44,
    EdgeInsets box = EdgeInsets.zero,
    double size = 21,
  }) => Obx(() {
    final stock = max ?? Cart.maxQty;
    final atLimit = Cart.to.qtyOf(variantId) >= min(stock, Cart.maxQty);
    return Builder(
      builder: (context) => _Step(
        icon: Icons.add_rounded,
        label: 'Add one more $name',
        width: width,
        box: box,
        size: size,
        color: context.colors.onPrimary.withValues(alpha: atLimit ? 0.45 : 1),
        onTap: () {
          if (atLimit) {
            showMessage(
              stock < Cart.maxQty
                  ? 'Only $stock available'
                  : 'You can order up to ${Cart.maxQty} of one item',
            );
            return;
          }
          unawaited(HapticFeedback.lightImpact());
          Cart.to.setQty(variantId, Cart.to.qtyOf(variantId) + 1);
        },
      ),
    );
  });

  static const height = 44.0;

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color? color;
  final double width;

  /// Where the icon stands in the area that can be tapped.
  final EdgeInsets box;
  final double size;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    button: true,
    label: label,
    child: Material(
      type: MaterialType.transparency,
      child: InkResponse(
        onTap: onTap,
        radius: 24,
        child: SizedBox(
          width: width,
          height: height,
          child: Padding(
            padding: EdgeInsets.only(top: box.top, bottom: box.bottom),
            child: Icon(icon, size: size, color: color ?? context.colors.onPrimary),
          ),
        ),
      ),
    ),
  );
}
