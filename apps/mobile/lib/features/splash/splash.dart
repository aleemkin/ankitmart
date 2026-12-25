import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/theme/app_theme.dart';
import '../../core/theme/art/cart_mark.dart';
import '../../core/theme/art/festival_art.dart';
import '../../core/theme/look_controller.dart';

/// The opening, over the app while its first page loads. It starts as Android's own splash screen
/// looks (LaunchTheme and splash_mark.xml, or splash_….png for a festival), so the two read as one:
/// the festival's wreath and the shop's name appear around the cart, and it fades into the shop.
class Splash extends StatefulWidget {
  const Splash({super.key, required this.ready, required this.child});

  /// The opening stays until this is done, however long the phone needs.
  final Future<void> ready;
  final Widget child;

  /// The cart's width, as in splash_mark.xml, and the circle the wreath leaves free around it.
  static const cart = 132.0, circle = 168.0;

  @override
  State<Splash> createState() => _SplashState();
}

class _SplashState extends State<Splash> with SingleTickerProviderStateMixin {
  late final _time = AnimationController(vsync: this, duration: const Duration(milliseconds: 700));
  bool _done = false;

  /// The page behind it can be seen from here on. Every start waits this long, so it's kept to about
  /// what the phone needs to get the app ready.
  static const _reveal = 0.65;
  bool _revealed = false;

  /// Stays the same when the admin's new choice arrives meanwhile: that one shows on the page behind.
  final _look = LookController.to.look.value;

  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    unawaited(_open(moving: !MediaQuery.disableAnimationsOf(context)));
  }

  Future<void> _open({required bool moving}) async {
    if (moving) await _time.animateTo(_reveal);
    await widget.ready;
    if (!mounted) return;
    LookController.to.shown();
    setState(() => _revealed = true);
    if (moving) await _time.forward();
    if (mounted) setState(() => _done = true);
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
      // Its animations wait until it's seen, so the opening has the phone to itself.
      TickerMode(key: const ValueKey('app'), enabled: _revealed, child: widget.child),
      if (!_done)
        Positioned.fill(
          child: AbsorbPointer(
            child: ExcludeSemantics(
              child: FadeTransition(
                opacity: ReverseAnimation(_part(_reveal, 1, Curves.easeIn)),
                child: _scene(context),
              ),
            ),
          ),
        ),
    ],
  );

  Widget _scene(BuildContext context) {
    final look = _look;
    final name = _part(0.12, 0.42);
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Material(
        color: look.ground,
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
            CartMark(look: look, width: Splash.cart, moving: true, onDark: true),
            Transform.translate(
              offset: Offset(0, Splash.circle / 2 + (look.isFestival ? 64 : 8)),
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
    final radius = Splash.circle / 2 + 16 * open;
    canvas.drawCircle(Offset.zero, radius, line(color, 1, 0.3 * open.clamp(0, 1)));
    for (var i = 0; i < _count; i++) {
      final at = Offset.fromDirection(2 * pi * i / _count - pi / 2 + time.value * 0.2, radius);
      placed(canvas, at, (i.isEven ? 1.15 : 0.8) * max(0, open), () => art.drawMotif(canvas, i));
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.art != art || old.color != color;
}
