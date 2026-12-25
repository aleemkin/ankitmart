import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/common.dart';
import 'product_gallery.dart';

/// Opens the photos full screen, starting at [index]. Returns the one that was open last.
Future<int?> showPhotos(BuildContext context, Product product, int index) => showGeneralDialog<int>(
  context: context,
  transitionDuration: MediaQuery.disableAnimationsOf(context)
      ? Duration.zero
      : const Duration(milliseconds: 200),
  transitionBuilder: (_, animation, _, child) => FadeTransition(opacity: animation, child: child),
  pageBuilder: (_, _, _) => _PhotoViewer(product: product, start: index),
);

/// Full-screen photos: pinch or double tap to zoom, drag to look around, and swipe sideways to
/// change photo while not zoomed in.
class _PhotoViewer extends StatefulWidget {
  const _PhotoViewer({required this.product, required this.start});
  final Product product;
  final int start;

  @override
  State<_PhotoViewer> createState() => _PhotoViewerState();
}

class _PhotoViewerState extends State<_PhotoViewer> {
  late final _pages = PageController(initialPage: widget.start);
  late int _index = widget.start;
  bool _zoomed = false;

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  void _close() => Navigator.pop(context, _index);

  @override
  Widget build(BuildContext context) {
    final images = widget.product.images;
    final several = images.length > 1;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _close();
      },
      child: Scaffold(
        backgroundColor: context.colors.card,
        body: SafeArea(
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 4, 8, 4),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(several ? '${_index + 1} / ${images.length}' : ''),
                    IconButton(
                      tooltip: 'Close photos',
                      onPressed: _close,
                      icon: const Icon(Icons.close_rounded),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: PageView.builder(
                  controller: _pages,
                  // Zoomed in, a drag looks around the photo instead.
                  physics: _zoomed ? const NeverScrollableScrollPhysics() : null,
                  itemCount: images.length,
                  onPageChanged: (index) => setState(() => _index = index),
                  itemBuilder: (_, index) => _ZoomPhoto(
                    url: images[index].lg,
                    label: '${widget.product.name}, photo ${index + 1}',
                    onZoom: (zoomed) {
                      if (zoomed != _zoomed) setState(() => _zoomed = zoomed);
                    },
                  ),
                ),
              ),
              if (several) PageDots(count: images.length, current: _index),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Text(
                  'Pinch or double tap to zoom',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ZoomPhoto extends StatefulWidget {
  const _ZoomPhoto({required this.url, required this.label, required this.onZoom});
  final String url, label;
  final ValueChanged<bool> onZoom;

  @override
  State<_ZoomPhoto> createState() => _ZoomPhotoState();
}

class _ZoomPhotoState extends State<_ZoomPhoto> {
  static const _tapScale = 2.5;
  final _view = TransformationController();
  Offset _tap = Offset.zero;

  @override
  void initState() {
    super.initState();
    _view.addListener(() => widget.onZoom(_view.value.getMaxScaleOnAxis() > 1.01));
  }

  @override
  void dispose() {
    _view.dispose();
    super.dispose();
  }

  /// Zooms in on the spot that was tapped, or back out.
  void _toggle() {
    _view.value = _view.value.getMaxScaleOnAxis() > 1.01
        ? Matrix4.identity()
        : (Matrix4.identity()
            ..translateByDouble(-_tap.dx * (_tapScale - 1), -_tap.dy * (_tapScale - 1), 0, 1)
            ..scaleByDouble(_tapScale, _tapScale, 1, 1));
  }

  @override
  Widget build(BuildContext context) => GestureDetector(
    onDoubleTapDown: (details) => _tap = details.localPosition,
    onDoubleTap: _toggle,
    child: InteractiveViewer(
      transformationController: _view,
      maxScale: 4,
      minScale: 1,
      child: NetImage(widget.url, label: widget.label),
    ),
  );
}
