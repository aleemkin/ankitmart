import 'dart:math';

import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../../core/delivery_location.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/art/greeting.dart';
import '../../../core/theme/festivals.dart';
import '../../../core/theme/festive_art.dart';
import '../../../core/widgets/common.dart';
import '../../../go.dart';

/// The top of the home page: the shop, where it delivers and the search.
/// While scrolling, everything but the search folds away, so it stays in reach and out of the way.
class HomeHeader extends SliverPersistentHeaderDelegate {
  HomeHeader({required this.inset, required this.text, required this.look});

  /// The status bar's height, which the header is drawn behind.
  final double inset;
  final TextScaler text;

  /// A festival adds its greeting, with the festival's drawings beside it.
  final AppLook look;

  static const _search = 50.0;

  double get _top => max(50, text.scale(15) * 1.3 + text.scale(12) * 1.3 + 10);
  double get _greeting => look.isFestival ? 52 : 0;

  @override
  double get maxExtent => inset + 8 + _top + _greeting + 10 + _search + 16;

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
                        child: Align(
                          alignment: Alignment.bottomLeft,
                          child: Row(
                            spacing: 14,
                            // The cart, the name and the pincode stand on one line.
                            crossAxisAlignment: CrossAxisAlignment.baseline,
                            textBaseline: TextBaseline.alphabetic,
                            children: [
                              BrandMark(color: colour, size: 19, cart: 42, moving: true),
                              const Expanded(
                                child: Align(
                                  alignment: Alignment.centerRight,
                                  heightFactor: 1,
                                  child: _DeliverTo(),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      if (look.isFestival)
                        Container(
                          height: _greeting,
                          alignment: Alignment.centerLeft,
                          // The drawings stand on the right.
                          padding: const EdgeInsets.only(top: 4, right: 96),
                          child: Greeting(look: look, moving: true),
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
  bool shouldRebuild(HomeHeader old) => old.inset != inset || old.text != text || old.look != look;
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
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.end,
          // From the bottom up: the row above lines up with the first child's text, the pincode.
          verticalDirection: VerticalDirection.up,
          children: [
            Text(
              area?.pincode ?? 'to see its products',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              semanticsLabel: area == null ? null : 'Delivering to ${area.pincode}',
              style: TextStyle(fontSize: 12, height: 1.3, color: colour, fontFeatures: tabular),
            ),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.location_on_rounded, size: 17, color: colour),
                const SizedBox(width: 3),
                Flexible(
                  child: Text(
                    area?.area ?? 'Choose an area',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 15,
                      height: 1.3,
                      fontWeight: FontWeight.w700,
                      color: colour,
                    ),
                  ),
                ),
                Icon(Icons.keyboard_arrow_down_rounded, size: 20, color: colour),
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
