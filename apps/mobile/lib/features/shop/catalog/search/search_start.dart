import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:lottie/lottie.dart';

import '../../../../core/theme/app_colors.dart';
import '../catalog_data.dart';
import '../category_tiles.dart';
import 'search_page.dart';

/// The search page before anything is typed: the last searches, and the categories to browse.
class SearchStart extends StatelessWidget {
  const SearchStart(this.controller, {super.key});
  final ProductSearchController controller;

  @override
  Widget build(BuildContext context) => Obx(
    () => CustomScrollView(
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      slivers: [
        if (controller.recent.isEmpty)
          const _Message(
            lottie: 'search-start',
            title: 'What are you looking for?',
            message: 'Search by product name, such as atta, milk or detergent.',
          )
        else ...[
          _Heading(
            'Recent searches',
            action: TextButton(onPressed: controller.forgetAll, child: const Text('Clear all')),
          ),
          SliverList.builder(
            itemCount: controller.recent.length,
            itemBuilder: (_, index) => _Recent(controller, controller.recent[index]),
          ),
        ],
        const _BrowseCategories(),
      ],
    ),
  );
}

/// Nothing found: says so, and offers the categories instead.
class NoResults extends StatelessWidget {
  const NoResults(this.query, {super.key});
  final String query;

  @override
  Widget build(BuildContext context) => CustomScrollView(
    physics: const AlwaysScrollableScrollPhysics(),
    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
    slivers: [
      _Message(
        lottie: 'no-results',
        title: 'No products match “$query” in your area',
        message: 'Check the spelling, or try a shorter word. Or browse a category below.',
      ),
      const _BrowseCategories(),
    ],
  );
}

class _Recent extends StatelessWidget {
  const _Recent(this.controller, this.text);
  final ProductSearchController controller;
  final String text;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: () {
      FocusScope.of(context).unfocus();
      controller.use(text);
    },
    child: Padding(
      padding: const EdgeInsets.only(left: 16, right: 4),
      child: Row(
        spacing: 12,
        children: [
          Icon(Icons.history_rounded, size: 20, color: context.colors.ink3),
          Expanded(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 15),
            ),
          ),
          IconButton(
            tooltip: 'Remove $text',
            icon: Icon(Icons.close_rounded, size: 18, color: context.colors.ink3),
            onPressed: () => controller.forget(text),
          ),
        ],
      ),
    ),
  );
}

class _Heading extends StatelessWidget {
  const _Heading(this.text, {this.action});
  final String text;
  final Widget? action;

  @override
  Widget build(BuildContext context) => SliverPadding(
    padding: const EdgeInsets.fromLTRB(16, 8, 4, 0),
    sliver: SliverToBoxAdapter(
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 48),
        child: Row(
          children: [
            Expanded(
              child: Semantics(
                header: true,
                child: Text(text, style: Theme.of(context).textTheme.titleMedium),
              ),
            ),
            ?action,
          ],
        ),
      ),
    ),
  );
}

class _Message extends StatelessWidget {
  const _Message({required this.lottie, required this.title, required this.message});
  final String lottie, title, message;

  @override
  Widget build(BuildContext context) => SliverPadding(
    padding: const EdgeInsets.fromLTRB(32, 12, 32, 8),
    sliver: SliverToBoxAdapter(
      child: Column(
        children: [
          Lottie.asset(
            'assets/lottie/$lottie.json',
            height: 150,
            animate: !MediaQuery.disableAnimationsOf(context),
          ),
          const SizedBox(height: 10),
          Text(title, style: Theme.of(context).textTheme.titleLarge, textAlign: TextAlign.center),
          const SizedBox(height: 6),
          Text(
            message,
            textAlign: TextAlign.center,
            style: TextStyle(color: context.colors.ink2, height: 1.4),
          ),
        ],
      ),
    ),
  );
}

class _BrowseCategories extends StatelessWidget {
  const _BrowseCategories();

  @override
  Widget build(BuildContext context) => Obx(() {
    final categories = Categories.to.all.data.value;
    if (categories == null || categories.isEmpty) return const SliverToBoxAdapter();
    return SliverMainAxisGroup(
      slivers: [
        const _Heading('Browse categories'),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
          sliver: CategorySliverGrid(categories),
        ),
      ],
    );
  });
}
