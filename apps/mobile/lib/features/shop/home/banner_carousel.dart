import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart' as api;
import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/common.dart';
import '../catalog/product/product_gallery.dart';

/// The admin's banners: 2:1 pictures that move on by themselves and can be swiped. They aren't
/// links. They hold still while touched, while out of sight, and for people who want less motion.
class BannerCarousel extends StatefulWidget {
  const BannerCarousel({super.key, required this.banners});
  final List<api.Banner> banners;

  @override
  State<BannerCarousel> createState() => _BannerCarouselState();
}

class _BannerCarouselState extends State<BannerCarousel> {
  static const _time = Duration(seconds: 5);
  static const _gap = 12.0;

  /// Far from both ends, so the banners go round either way.
  static const _rounds = 1000;

  PageController? _pages;
  double _fraction = 0;
  late int _page = widget.banners.length * _rounds;
  Timer? _timer;
  bool _held = false;
  bool _moves = false;

  int get _count => widget.banners.length;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final width = MediaQuery.sizeOf(context).width;
    // On tablets the next banner shows, instead of one huge picture.
    final fraction = _count < 2 ? 1.0 : (width - 32 + _gap) / width / (width >= 700 ? 1.6 : 1);
    if (fraction != _fraction) {
      final old = _pages;
      _fraction = fraction;
      _pages = PageController(initialPage: _page, viewportFraction: fraction);
      if (old != null) WidgetsBinding.instance.addPostFrameCallback((_) => old.dispose());
    }
    _moves = TickerMode.valuesOf(context).enabled && !MediaQuery.disableAnimationsOf(context);
    _restart();
  }

  @override
  void didUpdateWidget(BannerCarousel old) {
    super.didUpdateWidget(old);
    if (old.banners.length != _count) _restart();
  }

  /// Counted again after every change, so a banner someone swiped to gets its full time too.
  void _restart() {
    _timer?.cancel();
    if (!_moves || _held || _count < 2) return;
    _timer = Timer(_time, () {
      if (_pages?.hasClients ?? false) {
        _pages!.nextPage(duration: const Duration(milliseconds: 450), curve: Curves.easeInOutCubic);
      }
    });
  }

  void _hold(bool held) {
    _held = held;
    _restart();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pages?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_count == 0) return const SizedBox.shrink();
    final width = MediaQuery.sizeOf(context).width;
    final banner = _count < 2 ? width - 32 : width * _fraction - _gap;
    return Semantics(
      container: true,
      label: 'Offers',
      child: Column(
        spacing: 10,
        children: [
          SizedBox(
            height: banner / 2,
            child: Listener(
              onPointerDown: (_) => _hold(true),
              onPointerUp: (_) => _hold(false),
              onPointerCancel: (_) => _hold(false),
              child: PageView.builder(
                controller: _pages,
                itemCount: _count < 2 ? 1 : null,
                onPageChanged: (page) {
                  setState(() => _page = page);
                  _restart();
                },
                itemBuilder: (_, index) => Padding(
                  padding: EdgeInsets.symmetric(horizontal: _count < 2 ? 16 : _gap / 2),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(20),
                    child: ColoredBox(
                      color: context.colors.tile,
                      child: NetImage(widget.banners[index % _count].image.url, fit: BoxFit.cover),
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (_count > 1)
            PageDots(count: _count, current: _page % _count, color: context.colors.primary),
        ],
      ),
    );
  }
}
