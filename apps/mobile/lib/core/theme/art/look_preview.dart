import 'package:flutter/material.dart';

import '../app_colors.dart';
import '../app_theme.dart';
import '../festivals.dart';
import 'art_layers.dart';

/// A small sample of the shop wearing [look], for choosing one. It's a picture: it doesn't follow
/// the text size, and screen readers skip it.
class LookPreview extends StatelessWidget {
  const LookPreview({super.key, required this.look});
  final AppLook look;

  static const size = Size(164, 206);

  @override
  Widget build(BuildContext context) {
    final c = look.colors;
    return ExcludeSemantics(
      child: AspectRatio(
        aspectRatio: size.aspectRatio,
        child: FittedBox(
          child: MediaQuery.withNoTextScaling(
            child: Container(
              width: size.width,
              height: size.height,
              color: c.background,
              child: Column(
                children: [
                  _top(c),
                  const Spacer(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: [
                      for (final color in [c.primary, c.accent, c.primary, c.accent])
                        Container(
                          width: 27,
                          height: 27,
                          decoration: BoxDecoration(color: c.tile, shape: BoxShape.circle),
                          alignment: Alignment.center,
                          child: _bar(color, 11, 11),
                        ),
                    ],
                  ),
                  const Spacer(),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    child: Row(
                      spacing: 8,
                      children: [
                        Expanded(child: _product(c)),
                        Expanded(child: _product(c)),
                      ],
                    ),
                  ),
                  const Spacer(),
                  _tabs(c),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _top(AppColors c) => SizedBox(
    height: 76,
    width: double.infinity,
    child: Stack(
      children: [
        Positioned.fill(child: ArtLayers(look: look, preview: true)),
        Positioned(
          left: 10,
          top: 22,
          width: 78,
          child: Text(
            look.isFestival ? look.greeting : 'Fresh today',
            maxLines: 3,
            style: TextStyle(
              fontFamily: headingFont,
              fontWeight: FontWeight.w600,
              fontSize: 13,
              height: 1.15,
              color: c.onHeader,
            ),
          ),
        ),
      ],
    ),
  );

  Widget _product(AppColors c) => Container(
    padding: const EdgeInsets.all(5),
    decoration: BoxDecoration(
      color: c.card,
      borderRadius: BorderRadius.circular(9),
      border: Border.all(color: c.border),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 4,
      children: [
        Container(
          height: 21,
          decoration: BoxDecoration(color: c.tile, borderRadius: BorderRadius.circular(6)),
        ),
        _bar(c.ink3.withValues(alpha: 0.45), 38, 4),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [_bar(c.ink2, 18, 5), _bar(c.primary, 22, 11)],
        ),
      ],
    ),
  );

  Widget _tabs(AppColors c) => Container(
    height: 22,
    color: c.card,
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: [
        _bar(c.primary, 18, 8),
        for (var i = 0; i < 3; i++) _bar(c.ink3.withValues(alpha: 0.35), 8, 8),
      ],
    ),
  );

  Widget _bar(Color color, double width, double height) => Container(
    width: width,
    height: height,
    decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(height / 2)),
  );
}
