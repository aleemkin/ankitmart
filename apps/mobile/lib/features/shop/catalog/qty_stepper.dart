import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import '../../../core/cart.dart';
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

/// The small control on cards: a + that opens to the left into − 2 +. The + stays where it is, so
/// tapping it again adds another.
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

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final still = MediaQuery.disableAnimationsOf(context);
    final time = still ? Duration.zero : const Duration(milliseconds: 220);
    final opened = expanded
        ? Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              _Step.less(variantId, name, width: 36),
              ConstrainedBox(
                constraints: const BoxConstraints(minWidth: 22),
                child: Center(widthFactor: 1, child: _Count(variantId, name)),
              ),
            ],
          )
        : const SizedBox(height: _Step.height);
    return Stack(
      children: [
        // Drawn smaller than what can be tapped.
        Positioned.fill(
          top: 4,
          bottom: 4,
          left: 2,
          right: 2,
          child: AnimatedContainer(
            duration: time,
            decoration: BoxDecoration(
              color: expanded ? c.primary : c.card,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: c.primary, width: 1.5),
            ),
          ),
        ),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (still)
              opened
            else
              AnimatedSize(
                duration: time,
                curve: Curves.easeOutCubic,
                alignment: Alignment.centerRight,
                child: opened,
              ),
            if (expanded)
              _Step.more(variantId, name, max, width: 38)
            else
              _Step(
                icon: Icons.add_rounded,
                label: 'Add $name to cart',
                color: c.primary,
                onTap: onAdd ?? () {},
              ),
          ],
        ),
      ],
    );
  }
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
  });

  static Widget less(String variantId, String name, {double width = 44}) => _Step(
    icon: Icons.remove_rounded,
    label: 'Remove one $name',
    width: width,
    onTap: () {
      unawaited(HapticFeedback.lightImpact());
      Cart.to.setQty(variantId, Cart.to.qtyOf(variantId) - 1);
    },
  );

  /// At the limit it looks switched off, but a tap still says why it can't go up.
  static Widget more(String variantId, String name, int? max, {double width = 44}) => Obx(() {
    final stock = max ?? Cart.maxQty;
    final atLimit = Cart.to.qtyOf(variantId) >= min(stock, Cart.maxQty);
    return Builder(
      builder: (context) => _Step(
        icon: Icons.add_rounded,
        label: 'Add one more $name',
        width: width,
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
          child: Icon(icon, size: 21, color: color ?? context.colors.onPrimary),
        ),
      ),
    ),
  );
}
