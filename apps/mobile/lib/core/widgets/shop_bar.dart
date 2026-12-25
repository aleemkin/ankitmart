import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/app_colors.dart';

/// The top of every page but the home page: the look's colours, as at home, with the page itself
/// on a rounded sheet that starts just below.
class ShopBar extends StatelessWidget implements PreferredSizeWidget {
  const ShopBar({
    super.key,
    this.title,
    this.actions,
    this.titleSpacing,
    this.height = 56,
    this.below,
    this.belowHeight = 0,
  });

  final Widget? title;
  final List<Widget>? actions;
  final double? titleSpacing;

  /// The title's line.
  final double height;

  /// More in the coloured part, under the title, and how much room it takes.
  final Widget? below;
  final double belowHeight;

  static const _sheet = 22.0;

  @override
  Size get preferredSize => Size.fromHeight(height + belowHeight + _sheet);

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return AppBar(
      toolbarHeight: height,
      title: title,
      titleSpacing: titleSpacing,
      actions: actions,
      foregroundColor: c.onHeader,
      titleTextStyle: Theme.of(context).appBarTheme.titleTextStyle?.copyWith(color: c.onHeader),
      backgroundColor: c.header.last,
      scrolledUnderElevation: 0,
      systemOverlayStyle: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      flexibleSpace: DecoratedBox(
        decoration: BoxDecoration(gradient: LinearGradient(colors: c.header)),
        child: const SizedBox.expand(),
      ),
      bottom: PreferredSize(
        preferredSize: Size.fromHeight(belowHeight + _sheet),
        child: Column(
          children: [
            if (below != null) SizedBox(height: belowHeight, child: below),
            const SheetEdge(height: _sheet),
          ],
        ),
      ),
    );
  }
}

/// The rounded top edge of the sheet a page lies on.
class SheetEdge extends StatelessWidget {
  const SheetEdge({super.key, required this.height});
  final double height;

  @override
  Widget build(BuildContext context) => Container(
    height: height,
    decoration: BoxDecoration(
      color: context.colors.background,
      borderRadius: BorderRadius.vertical(top: Radius.circular(height)),
    ),
  );
}
