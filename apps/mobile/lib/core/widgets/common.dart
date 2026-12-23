import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../links.dart';
import '../shop.dart';
import '../theme/app_colors.dart';
import '../theme/app_theme.dart';

/// A button that shows a spinner and can't be pressed again while [onPressed] is running.
class BusyButton extends StatefulWidget {
  const BusyButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.outlined = false,
    this.danger = false,
  });

  final String label;
  final Future<void> Function()? onPressed;
  final IconData? icon;
  final bool outlined, danger;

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

/// The shop's logo with its name.
class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.color, this.size = 20});
  final Color? color;
  final double size;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    spacing: size * 0.4,
    children: [
      Container(
        padding: EdgeInsets.all(size * 0.15),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(size * 0.4),
        ),
        child: ExcludeSemantics(child: Image.asset('assets/brand/mark.png', height: size * 1.25)),
      ),
      Text(
        'Ankitmart',
        style: TextStyle(
          fontFamily: brandFont,
          fontWeight: FontWeight.w800,
          fontSize: size,
          color: color ?? context.colors.ink,
        ),
      ),
    ],
  );
}
