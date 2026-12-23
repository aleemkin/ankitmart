import 'dart:math';

import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/delivery_location.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/festive_art.dart';
import '../../../core/widgets/common.dart';
import '../../../go.dart';

/// The top of the home page: the shop, where it delivers, the festival's greeting and the search.
/// While scrolling, everything but the search folds away, so it stays in reach and out of the way.
class HomeHeader extends SliverPersistentHeaderDelegate {
  HomeHeader({required this.inset, required this.text, required this.greeting});

  /// The status bar's height, which the header is drawn behind.
  final double inset;
  final TextScaler text;

  /// "Happy Diwali", or empty on ordinary days.
  final String greeting;

  static const _search = 50.0;

  double get _top => max(48, text.scale(11.5) * 1.3 + text.scale(14.5) * 1.3 + 8);
  double get _greeting => greeting.isEmpty ? 0 : text.scale(25) * 1.25 + 12;

  @override
  double get maxExtent => inset + 8 + _top + _greeting + 12 + _search + 16;

  @override
  double get minExtent => inset + 8 + _search + 10;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) {
    final folded = (shrinkOffset / (maxExtent - minExtent)).clamp(0.0, 1.0);
    final colour = context.colors.onHeader;
    return FestiveHeader(
      child: SizedBox.expand(
        child: Stack(
          children: [
            Positioned(
              top: inset + 8 - shrinkOffset * 0.5,
              left: 16,
              right: 16,
              child: IgnorePointer(
                ignoring: folded > 0.5,
                child: Opacity(
                  opacity: (1 - folded * 1.8).clamp(0.0, 1.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SizedBox(
                        height: _top,
                        child: Row(
                          spacing: 14,
                          children: [
                            // A logo: large text would only take room from the area's name.
                            MediaQuery.withClampedTextScaling(
                              maxScaleFactor: 1,
                              child: BrandMark(color: colour, size: 19),
                            ),
                            const Expanded(child: _DeliverTo()),
                          ],
                        ),
                      ),
                      if (greeting.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 12),
                          // Large text on a small phone would lose the last word.
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerLeft,
                            child: Text(
                              greeting,
                              maxLines: 1,
                              style: TextStyle(
                                fontFamily: headingFont,
                                fontSize: 25,
                                height: 1.25,
                                fontWeight: FontWeight.w600,
                                color: colour,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            Positioned(
              left: 16,
              right: 16,
              bottom: 16 - 6 * folded,
              height: _search,
              child: const _SearchField(),
            ),
          ],
        ),
      ),
    );
  }

  @override
  bool shouldRebuild(HomeHeader old) =>
      old.inset != inset || old.text != text || old.greeting != greeting;
}

/// Where the shop delivers for this customer. A tap changes it.
class _DeliverTo extends StatelessWidget {
  const _DeliverTo();

  @override
  Widget build(BuildContext context) => Obx(() {
    final colour = context.colors.onHeader;
    final area = DeliveryLocation.to.area.value;
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: Go.location,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              area == null ? 'Delivering to' : 'Delivering to ${area.pincode}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 11.5, height: 1.3, color: colour),
            ),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.location_on_rounded, size: 16, color: colour),
                const SizedBox(width: 3),
                Flexible(
                  child: Text(
                    area?.area ?? 'Choose an area',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 14.5,
                      height: 1.3,
                      fontWeight: FontWeight.w700,
                      color: colour,
                    ),
                  ),
                ),
                Icon(Icons.keyboard_arrow_down_rounded, size: 19, color: colour),
              ],
            ),
          ],
        ),
      ),
    );
  });
}

/// Looks like a search field; typing happens on the search page.
class _SearchField extends StatelessWidget {
  const _SearchField();

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      label: 'Search products',
      excludeSemantics: true,
      onTap: Go.search,
      child: Material(
        color: c.card,
        borderRadius: BorderRadius.circular(15),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: Go.search,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: Row(
              spacing: 10,
              children: [
                Icon(Icons.search_rounded, color: c.primary),
                Expanded(
                  child: Text(
                    'Search for rice, milk, soap…',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 15, color: c.ink3),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
