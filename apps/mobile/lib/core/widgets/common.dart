import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../device/links.dart';
import '../state/shop.dart';
import '../theme/app_colors.dart';
import '../theme/app_theme.dart';
import '../theme/art/cart_mark.dart';
import '../theme/look_controller.dart';
import 'stands_on_baseline.dart';

/// A button that shows a spinner and can't be pressed again while [onPressed] is running.
class BusyButton extends StatefulWidget {
  const BusyButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.outlined = false,
    this.plain = false,
    this.danger = false,
  });

  final String label;
  final Future<void> Function()? onPressed;
  final IconData? icon;

  /// How loud it is: filled if neither. A [plain] one is only its words.
  final bool outlined, plain;
  final bool danger;

  @override
  State<BusyButton> createState() => _BusyButtonState();
}

class _BusyButtonState extends State<BusyButton> {
  bool _busy = false;

  Future<void> _press() async {
    setState(() => _busy = true);
    try {
      await widget.onPressed!();
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final onPressed = widget.onPressed == null || _busy ? null : _press;
    final danger = context.colors.danger;
    final child = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      spacing: 8,
      children: [
        if (_busy)
          const SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2.4))
        else if (widget.icon != null)
          Icon(widget.icon, size: 20),
        Flexible(child: Text(widget.label, textAlign: TextAlign.center)),
      ],
    );
    if (widget.plain) {
      return TextButton(
        style: widget.danger ? TextButton.styleFrom(foregroundColor: danger) : null,
        onPressed: onPressed,
        child: child,
      );
    }
    return widget.outlined
        ? OutlinedButton(
            style: widget.danger ? OutlinedButton.styleFrom(foregroundColor: danger) : null,
            onPressed: onPressed,
            child: child,
          )
        : FilledButton(
            style: widget.danger ? FilledButton.styleFrom(backgroundColor: danger) : null,
            onPressed: onPressed,
            child: child,
          );
  }
}

/// A picture from the API, or a basket when there is none or it can't be loaded.
class NetImage extends StatelessWidget {
  const NetImage(this.url, {super.key, this.fit = BoxFit.contain, this.label});
  final String? url;
  final BoxFit fit;

  /// What it shows, for screen readers. Without it they skip the picture.
  final String? label;

  @override
  Widget build(BuildContext context) {
    final empty = Center(
      child: Icon(Icons.shopping_basket_outlined, color: context.colors.ink3, size: 28),
    );
    final image = url == null
        ? empty
        : CachedNetworkImage(
            imageUrl: url!,
            fit: fit,
            width: double.infinity,
            height: double.infinity,
            fadeInDuration: const Duration(milliseconds: 150),
            errorWidget: (_, _, _) => empty,
          );
    return label == null
        ? ExcludeSemantics(child: image)
        : Semantics(image: true, label: label, child: image);
  }
}

/// "Call the shop". Nothing is shown while the admin hasn't set the shop's phone number.
class CallShopButton extends StatelessWidget {
  const CallShopButton({super.key});

  @override
  Widget build(BuildContext context) => Obx(() {
    final phone = Shop.to.phone;
    if (phone == null) return const SizedBox.shrink();
    return OutlinedButton.icon(
      onPressed: () => callPhone(phone),
      icon: const Icon(Icons.call_outlined, size: 20),
      label: const Text('Call the shop'),
    );
  });
}

/// The shop's logo with its name. The cart carries the festival's things while its theme is on.
class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.color, this.size = 20, this.cart, this.moving = false});

  /// The name's colour on a coloured background, where the cart is white too.
  final Color? color;
  final double size;

  /// The cart's width, if it should be bigger than the name asks for.
  final double? cart;
  final bool moving;

  @override
  Widget build(BuildContext context) {
    final cart = this.cart ?? size * 1.5;
    return Row(
      mainAxisSize: MainAxisSize.min,
      // The wheels stand on the line the name is written on.
      crossAxisAlignment: CrossAxisAlignment.baseline,
      textBaseline: TextBaseline.alphabetic,
      spacing: size * 0.5,
      children: [
        Obx(() {
          final look = LookController.to.look.value;
          return StandsOnBaseline(
            child: CartMark(look: look, width: cart, moving: moving, onDark: color != null),
          );
        }),
        // A logo, so it doesn't grow with the phone's text size.
        MediaQuery.withNoTextScaling(
          child: Text(
            'Ankitmart',
            style: TextStyle(
              fontFamily: brandFont,
              fontWeight: FontWeight.w800,
              fontSize: size,
              color: color ?? context.colors.ink,
            ),
          ),
        ),
      ],
    );
  }
}
