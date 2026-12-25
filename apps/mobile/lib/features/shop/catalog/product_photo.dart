import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// A picture on a softly tinted tile. Multiplying it with the tint makes a photo's white background
/// disappear, so there's no white square on the tile.
class PhotoTile extends StatelessWidget {
  const PhotoTile(
    this.url, {
    super.key,
    this.radius = 18,
    this.padding = 10,
    this.muted = false,
    this.selected = false,
    this.label,
    this.tint,
  });

  final String? url;
  final double radius, padding;

  /// Out of stock.
  final bool muted;

  /// In the cart: gets an outline.
  final bool selected;

  /// What it shows, for screen readers. Without it they skip the picture.
  final String? label;

  /// Another colour for the tile than the usual one.
  final Color? tint;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tint = this.tint ?? c.tile;
    final empty = Center(child: Icon(Icons.shopping_basket_outlined, color: c.ink3, size: 28));
    final photo = url == null
        ? empty
        : ClipRRect(
            borderRadius: BorderRadius.circular((radius - padding / 2).clamp(4, 40)),
            child: CachedNetworkImage(
              imageUrl: url!,
              color: tint,
              colorBlendMode: BlendMode.multiply,
              fit: BoxFit.contain,
              width: double.infinity,
              height: double.infinity,
              fadeInDuration: const Duration(milliseconds: 150),
              errorWidget: (_, _, _) => empty,
            ),
          );
    return AnimatedContainer(
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 200),
      decoration: BoxDecoration(color: tint, borderRadius: BorderRadius.circular(radius)),
      foregroundDecoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: c.primary.withValues(alpha: selected ? 1 : 0), width: 2),
      ),
      padding: EdgeInsets.all(padding),
      child: Opacity(
        opacity: muted ? 0.4 : 1,
        child: label == null
            ? ExcludeSemantics(child: photo)
            : Semantics(image: true, label: label, child: photo),
      ),
    );
  }
}
