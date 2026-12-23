import 'dart:math';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import 'photo_viewer.dart';
import 'product_photo.dart';

/// The product's photos to swipe through; a tap opens them full screen to zoom.
class ProductGallery extends StatefulWidget {
  const ProductGallery({super.key, required this.product, this.muted = false});
  final Product product;
  final bool muted;

  static double height(BuildContext context) =>
      min(MediaQuery.sizeOf(context).width * 0.86, MediaQuery.sizeOf(context).height * 0.42);

  @override
  State<ProductGallery> createState() => _ProductGalleryState();
}

class _ProductGalleryState extends State<ProductGallery> {
  final _pages = PageController();
  int _index = 0;

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  Future<void> _open(int index) async {
    final last = await showPhotos(context, widget.product, index);
    // Back on the photo that was looked at last.
    if (mounted && last != null && last != _index && _pages.hasClients) _pages.jumpToPage(last);
  }

  @override
  Widget build(BuildContext context) {
    final images = widget.product.images;
    final name = widget.product.name;
    return Container(
      height: ProductGallery.height(context),
      decoration: BoxDecoration(
        color: context.colors.tile,
        borderRadius: const BorderRadius.vertical(bottom: Radius.circular(28)),
      ),
      child: images.isEmpty
          ? const PhotoTile(null)
          : Column(
              children: [
                Expanded(
                  child: PageView.builder(
                    controller: _pages,
                    itemCount: images.length,
                    onPageChanged: (index) => setState(() => _index = index),
                    itemBuilder: (_, index) => Semantics(
                      button: true,
                      hint: 'Opens the photo full screen',
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => _open(index),
                        child: Center(
                          child: AspectRatio(
                            aspectRatio: 1,
                            child: PhotoTile(
                              images[index].lg,
                              muted: widget.muted,
                              label: index == 0 ? name : '$name, photo ${index + 1}',
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                if (images.length > 1) PageDots(count: images.length, current: _index),
                const SizedBox(height: 14),
              ],
            ),
    );
  }
}

/// Which of a few pages is open.
class PageDots extends StatelessWidget {
  const PageDots({super.key, required this.count, required this.current, this.color});
  final int count, current;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final color = this.color ?? context.colors.ink;
    return ExcludeSemantics(
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 6,
        children: [
          for (var i = 0; i < count; i++)
            AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              width: i == current ? 18 : 6,
              height: 6,
              decoration: BoxDecoration(
                color: color.withValues(alpha: i == current ? 1 : 0.3),
                borderRadius: BorderRadius.circular(3),
              ),
            ),
        ],
      ),
    );
  }
}
