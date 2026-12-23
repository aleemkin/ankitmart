import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/art/cart_mark.dart';
import '../../core/theme/art/festival_art.dart';
import '../../core/theme/look_controller.dart';

/// The opening, over the app while its first page loads. It starts as Android's own splash screen
/// looks (res/drawable/splash_mark.xml), so the two read as one: the cart drives off, the festival's
/// scene and the shop's name appear, and it fades into the shop.
class Splash extends StatefulWidget {
  const Splash({super.key, required this.child});
  final Widget child;

  /// The white disc and the cart in it, as in splash_mark.xml.
  static const disc = 132.0, cart = 100.0;

  @override
  State<Splash> createState() => _SplashState();
}

class _SplashState extends State<Splash> with SingleTickerProviderStateMixin {
  late final _time = AnimationController(vsync: this, duration: const Duration(milliseconds: 1700));
  bool _done = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_done || _time.isAnimating) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _done = true;
    } else {
      _time.forward().whenComplete(() {
        if (mounted) setState(() => _done = true);
      });
    }
  }

  @override
  void dispose() {
    _time.dispose();
    super.dispose();
  }

  Animation<double> _part(double from, double to, [Curve curve = Curves.easeOutCubic]) =>
      CurvedAnimation(
        parent: _time,
        curve: Interval(from, to, curve: curve),
      );

  @override
  Widget build(BuildContext context) => Stack(
    children: [
      // The same place in the tree with and without the splash, so the page under it isn't rebuilt.
      KeyedSubtree(key: const ValueKey('app'), child: widget.child),
      if (!_done)
        Positioned.fill(
          child: AbsorbPointer(
            child: ExcludeSemantics(
              child: FadeTransition(
                opacity: ReverseAnimation(_part(0.82, 1, Curves.easeIn)),
                child: _scene(context),
              ),
            ),
          ),
        ),
    ],
  );

  Widget _scene(BuildContext context) {
    final look = LookController.to.look.value;
    final name = _part(0.12, 0.42);
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Material(
        color: const AppColors().primary,
        child: Stack(
          alignment: Alignment.center,
          children: [
            Positioned.fill(
              child: FadeTransition(
                opacity: _part(0, 0.3),
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: look.colors.header,
                    ),
                  ),
                ),
              ),
            ),
            if (FestivalArt.of(look) case final art?)
              CustomPaint(painter: _RingPainter(art, look.colors.onHeader, _time)),
            Container(
              width: Splash.disc,
              height: Splash.disc,
              alignment: Alignment.center,
              decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
              // Room for what the festival's cart carries.
              child: SlideTransition(
                position: Tween(
                  begin: Offset.zero,
                  end: Offset(0, look.isFestival ? 0.24 : 0),
                ).animate(_part(0, 0.3)),
                child: CartMark(look: look, width: Splash.cart, moving: true),
              ),
            ),
            Transform.translate(
              offset: Offset(0, Splash.disc / 2 + (look.isFestival ? 76 : 40)),
              child: FadeTransition(
                opacity: name,
                child: SlideTransition(
                  position: Tween(begin: const Offset(0, 0.5), end: Offset.zero).animate(name),
                  child: MediaQuery.withNoTextScaling(
                    child: Text(
                      'Ankitmart',
                      style: TextStyle(
                        fontFamily: brandFont,
                        fontWeight: FontWeight.w800,
                        fontSize: 30,
                        color: look.colors.onHeader,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// The festival's small drawings in a wreath around the logo, which opens and turns slowly.
class _RingPainter extends CustomPainter {
  _RingPainter(this.art, this.color, this.time) : super(repaint: time);
  final FestivalArt art;
  final Color color;
  final Animation<double> time;

  static const _count = 14;

  @override
  void paint(Canvas canvas, Size size) {
    final open = Curves.easeOutBack.transform((time.value / 0.4).clamp(0, 1));
    if (open <= 0) return;
    final radius = Splash.disc / 2 + 26 * open;
    canvas.drawCircle(Offset.zero, radius, line(color, 1, 0.3 * open.clamp(0, 1)));
    for (var i = 0; i < _count; i++) {
      final at = Offset.fromDirection(2 * pi * i / _count - pi / 2 + time.value * 0.5, radius);
      placed(canvas, at, (i.isEven ? 1.15 : 0.8) * max(0, open), () => art.motif(canvas, i));
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.art != art || old.color != color;
}
