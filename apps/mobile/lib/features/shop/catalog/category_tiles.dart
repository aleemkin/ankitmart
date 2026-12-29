import 'dart:math';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import 'card_parts.dart';
import 'product_photo.dart';

SliverGridDelegate _tiles(BuildContext context, double width, double tile) {
  const gap = 12.0;
  // Wider with large text, so that no word of a name is broken in two.
  final columns = max(2, (width + gap) ~/ (tile * textFactor(context) + gap));
  final size = (width - gap * (columns - 1)) / columns;
  final text = MediaQuery.textScalerOf(context).scale(12) * 1.25;
  return SliverGridDelegateWithFixedCrossAxisCount(
    crossAxisCount: columns,
    crossAxisSpacing: gap,
    mainAxisSpacing: 14,
    mainAxisExtent: size + 7 + text.ceil() * 2,
  );
}

/// The categories, each with its picture on a tile and its name below. [tile] is about how wide a
/// tile is at the usual text size: small ones fit four in a row on a phone.
class CategorySliverGrid extends StatelessWidget {
  const CategorySliverGrid(this.categories, {super.key, this.tile = 72});

  /// Null while they load.
  final List<Category>? categories;
  final double tile;

  @override
  Widget build(BuildContext context) => SliverLayoutBuilder(
    builder: (context, constraints) => SliverGrid.builder(
      gridDelegate: _tiles(context, constraints.crossAxisExtent, tile),
      itemCount: categories?.length ?? 8,
      itemBuilder: (_, index) => switch (categories) {
        final all? => _CategoryTile(all[index]),
        null => const Align(
          alignment: Alignment.topCenter,
          child: AspectRatio(aspectRatio: 1, child: Skeleton(radius: 18)),
        ),
      },
    ),
  );
}

class _CategoryTile extends StatelessWidget {
  const _CategoryTile(this.category);
  final Category category;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => Go.category(category.slug, category.name),
      child: Column(
        spacing: 7,
        children: [
          AspectRatio(aspectRatio: 1, child: PhotoTile(category.image?.url, padding: 8)),
          Expanded(
            child: Text(
              category.name,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 12,
                height: 1.25,
                fontWeight: FontWeight.w600,
                color: context.colors.ink,
              ),
            ),
          ),
        ],
      ),
    ),
  );
}
