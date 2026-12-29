import 'package:ankitmart_api/ankitmart_api.dart' show Category;
import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/search_entry.dart';
import '../../../core/widgets/shop_bar.dart';
import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../catalog/card_parts.dart';
import '../catalog/catalog_data.dart';
import '../catalog/product_photo.dart';

/// Every category, for the Categories tab.
class CategoriesPage extends StatefulWidget {
  const CategoriesPage({super.key});

  @override
  State<CategoriesPage> createState() => _CategoriesPageState();
}

class _CategoriesPageState extends State<CategoriesPage> {
  @override
  void initState() {
    super.initState();
    Categories.to.ensure();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: const ShopBar(
      title: Text('All categories'),
      below: Padding(padding: EdgeInsets.fromLTRB(16, 2, 16, 14), child: SearchEntry()),
      belowHeight: 66,
    ),
    body: ResourceView(
      resource: Categories.to.all,
      skeleton: const _Tiles(null),
      builder: (_, categories) => categories.isEmpty
          ? const EmptyState(
              lottie: 'empty-box',
              title: 'Nothing here yet',
              message: 'The shop is still filling its shelves. Please check back soon.',
            )
          : _Tiles(categories),
    ),
  );
}

/// Two big tiles in a row (one with very large text), each with its name on top and its picture in the corner.
class _Tiles extends StatelessWidget {
  const _Tiles(this.categories);

  /// Null while they load.
  final List<Category>? categories;

  @override
  Widget build(BuildContext context) => CustomScrollView(
    physics: const AlwaysScrollableScrollPhysics(),
    slivers: [
      SliverPadding(
        padding: EdgeInsets.fromLTRB(16, 0, 16, 24 + MediaQuery.paddingOf(context).bottom),
        sliver: SliverGrid.builder(
          gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
            maxCrossAxisExtent: 240 * textFactor(context),
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            mainAxisExtent: 88 + MediaQuery.textScalerOf(context).scale(15) * 1.25 * 2,
          ),
          itemCount: categories?.length ?? 8,
          itemBuilder: (_, index) => switch (categories) {
            final all? => _Tile(all[index], index),
            null => const Skeleton(radius: 22),
          },
        ),
      ),
    ],
  );
}

class _Tile extends StatelessWidget {
  const _Tile(this.category, this.index);
  final Category category;
  final int index;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    // Three light shades in turn, so that in two columns no neighbours are alike.
    final shades = [
      Color.lerp(c.soft, c.primary, 0.05)!,
      Color.lerp(c.card, c.accent, 0.24)!,
      c.offerSoft,
    ];
    final shade = shades[index % shades.length];
    return Semantics(
      button: true,
      child: Material(
        color: shade,
        borderRadius: BorderRadius.circular(22),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => Go.category(category.slug, category.name),
          child: Stack(
            children: [
              Positioned(
                right: 6,
                bottom: 4,
                child: SizedBox.square(
                  dimension: 86,
                  child: PhotoTile(category.image?.url, tint: shade, padding: 4),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 13, 14, 0),
                child: Text(
                  category.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 15,
                    height: 1.25,
                    fontWeight: FontWeight.w800,
                    color: c.ink,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
