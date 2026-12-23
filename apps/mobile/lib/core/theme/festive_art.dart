import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';

import 'art/art_layers.dart';
import 'art/festival_art.dart';
import 'festivals.dart';
import 'look_controller.dart';

export 'art/look_preview.dart';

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

/// A strip of small festival drawings between two sections. Classic has none.
class FestiveDivider extends StatelessWidget {
  const FestiveDivider({super.key, this.look});
  final AppLook? look;

  @override
  Widget build(BuildContext context) =>
      look == null ? Obx(() => _strip(LookController.to.look.value)) : _strip(look!);

  Widget _strip(AppLook look) {
    final art = FestivalArt.of(look);
    if (art == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: RepaintBoundary(
        child: CustomPaint(
          size: const Size(double.infinity, 26),
          painter: _DividerPainter(art, look.colors.accent),
        ),
      ),
    );
  }
}

class _DividerPainter extends CustomPainter {
  const _DividerPainter(this.art, this.color);
  final FestivalArt art;
  final Color color;

  static const _count = 5, _gap = 30.0;

  @override
  void paint(Canvas canvas, Size size) {
    final middle = size.center(Offset.zero);
    for (var i = 0; i < _count; i++) {
      placed(canvas, middle + Offset((i - _count ~/ 2) * _gap, 0), 1, () => art.motif(canvas, i));
    }
    // A thread on both sides, fading out towards the edges.
    final inner = _count / 2 * _gap + 2;
    final length = middle.dx - inner;
    if (length <= 0) return;
    for (final side in const [-1.0, 1.0]) {
      final start = middle + Offset(side * inner, 0), end = middle + Offset(side * middle.dx, 0);
      canvas.drawLine(
        start,
        end,
        Paint()
          ..strokeWidth = 1.5
          ..shader = LinearGradient(
            begin: side < 0 ? Alignment.centerRight : Alignment.centerLeft,
            end: side < 0 ? Alignment.centerLeft : Alignment.centerRight,
            colors: [color, color.withValues(alpha: 0)],
          ).createShader(Rect.fromPoints(start, end).inflate(1)),
      );
    }
  }

  @override
  bool shouldRepaint(_DividerPainter old) => old.art != art || old.color != color;
}
