import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import 'art/art_layers.dart';
import 'art/festival_art.dart';
import 'art/loop.dart';
import 'art/sprites.dart';
import 'festivals.dart';
import 'look_controller.dart';

/// The coloured top of a page: the look's gradient with the festival drawn on it, behind [child].
/// Classic is only the gradient. It is as big as its child, which adds its own SafeArea.
class FestiveHeader extends StatelessWidget {
  const FestiveHeader({super.key, required this.child, this.look, this.ground = 66});
  final Widget child;

  /// How much of the bottom the child covers, so that lamps stand above it. The default is the home
  /// page's search field with the space below it.
  final double ground;

  /// Another look than the one the app wears now.
  final AppLook? look;

  @override
  Widget build(BuildContext context) => AnnotatedRegion<SystemUiOverlayStyle>(
    value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
    child: look == null ? Obx(() => _header(LookController.to.look.value)) : _header(look!),
  );

  Widget _header(AppLook look) => Stack(
    children: [
      Positioned.fill(
        child: ArtLayers(look: look, ground: ground),
      ),
      child,
    ],
  );
}

/// The festival's decoration across the page, between two sections: a toran, a string of lanterns,
/// a row of lamps. Classic has none.
class FestiveDivider extends StatelessWidget {
  const FestiveDivider({super.key, this.look});
  final AppLook? look;

  @override
  Widget build(BuildContext context) =>
      look == null ? Obx(() => _band(LookController.to.look.value)) : _band(look!);

  Widget _band(AppLook look) => switch (FestivalArt.of(look)) {
    null => const SizedBox.shrink(),
    final art => Padding(
      padding: const EdgeInsets.only(top: 16),
      child: ExcludeSemantics(child: _Band(art)),
    ),
  };
}

class _Band extends StatefulWidget {
  const _Band(this.art);
  final FestivalArt art;

  @override
  State<_Band> createState() => _BandState();
}

class _BandState extends State<_Band> with LoopState {
  @override
  Duration get period => const Duration(seconds: 12);
  @override
  double get rest => 0.3;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: FestivalArt.bandHeight,
    width: double.infinity,
    child: ClipRect(
      child: Stack(
        fit: StackFit.expand,
        children: [
          RepaintBoundary(child: CustomPaint(painter: _BandPainter(widget.art))),
          RepaintBoundary(child: CustomPaint(painter: _BandPainter(widget.art, loop))),
        ],
      ),
    ),
  );
}

/// With [motion] the moving part of the band, without it the still part.
class _BandPainter extends CustomPainter {
  const _BandPainter(this.art, [this.motion]) : super(repaint: motion);
  final FestivalArt art;
  final ValueNotifier<double>? motion;

  @override
  void paint(Canvas canvas, Size size) => switch (motion) {
    null => Sprites.draw(
      canvas,
      (art.runtimeType, 'band', size),
      Offset.zero & size,
      (canvas) => art.bandStill(canvas, size),
      density: Sprites.screen,
    ),
    final motion => art.bandMoving(canvas, size, motion.value),
  };

  @override
  bool shouldRepaint(_BandPainter old) => old.art != art;
}
