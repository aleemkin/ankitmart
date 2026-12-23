import 'package:ankitmart_api/ankitmart_api.dart' show Category;
import 'package:flutter/material.dart';

import '../../../core/widgets/states.dart';
import '../../../go.dart';
import '../catalog/catalog_data.dart';
import '../catalog/category_tiles.dart';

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
    appBar: AppBar(
      title: const Text('All categories'),
      actions: [
        IconButton(
          tooltip: 'Search products',
          onPressed: Go.search,
          icon: const Icon(Icons.search_rounded),
        ),
        const SizedBox(width: 4),
      ],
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

class _Tiles extends StatelessWidget {
  const _Tiles(this.categories);
  final List<Category>? categories;

  @override
  Widget build(BuildContext context) => CustomScrollView(
    physics: const AlwaysScrollableScrollPhysics(),
    slivers: [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        sliver: CategorySliverGrid(categories, tile: 100),
      ),
    ],
  );
}
