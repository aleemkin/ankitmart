import 'package:flutter/material.dart';

import '../festivals.dart';
import 'festival_art.dart';

/// A look's gradient, then the festival's still drawings, then the moving ones. Each layer has its
/// own RepaintBoundary, so a flickering flame doesn't repaint the rest of the page. Nothing moves
/// when the phone's animations are off, or when the page is hidden (TickerMode).
class ArtLayers extends StatefulWidget {
  const ArtLayers({super.key, required this.look, this.ground = 0, this.preview = false});
  final AppLook look;

  /// How much of the bottom the header's child covers.
  final double ground;

  /// A small picture of the header, which doesn't move.
  final bool preview;

  @override
  State<ArtLayers> createState() => _ArtLayersState();
}

class _ArtLayersState extends State<ArtLayers> with SingleTickerProviderStateMixin {
  late final _motion = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 12),
    value: 0.3,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _play();
  }

  @override
  void didUpdateWidget(ArtLayers old) {
    super.didUpdateWidget(old);
    if (old.look != widget.look || old.ground != widget.ground) _full = Size.zero;
    _play();
  }

  void _play() {
    final moves =
        !widget.preview && widget.look.isFestival && !MediaQuery.disableAnimationsOf(context);
    if (!moves) {
      _motion.stop();
    } else if (!_motion.isAnimating) {
      _motion.repeat();
    }
  }

  @override
  void dispose() {
    _motion.dispose();
    super.dispose();
  }

  // A header that folds while scrolling keeps the art of its full size, cut off at the bottom:
  // otherwise everything would shrink and be drawn again for every pixel.
  Size _full = Size.zero;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: DecoratedBox(
      decoration: BoxDecoration(gradient: LinearGradient(colors: widget.look.colors.header)),
      child: switch (FestivalArt.of(widget.look)) {
        null => null,
        final art => ClipRect(
          child: LayoutBuilder(
            builder: (context, box) {
              final folding = box.maxWidth == _full.width && box.maxHeight < _full.height;
              if (!folding) _full = box.biggest;
              return OverflowBox(
                alignment: Alignment.topCenter,
                minHeight: _full.height,
                maxHeight: _full.height,
                child: _layers(art, widget.preview ? 0 : MediaQuery.paddingOf(context).top),
              );
            },
          ),
        ),
      },
    ),
  );

  Widget _layers(FestivalArt art, double top) {
    ArtFrame frame(Size size) =>
        ArtFrame(size, top: top, ground: widget.ground, unit: widget.preview ? 0.68 : null);
    final place = (top, widget.ground);
    return Stack(
      fit: StackFit.expand,
      children: [
        RepaintBoundary(child: CustomPaint(painter: _StillPainter(art, frame, place))),
        RepaintBoundary(child: CustomPaint(painter: _MovingPainter(art, frame, place, _motion))),
        _Veil(widget.look, 0.7, const Alignment(-0.2, 0), const Alignment(0.5, 0)),
        // The phone's clock and icons, and the first row of text below them.
        if (!widget.preview)
          Positioned(
            left: 0,
            right: 0,
            top: 0,
            height: top + 70,
            child: _Veil(widget.look, 0.45, const Alignment(0, 0.4), Alignment.bottomCenter),
          ),
      ],
    );
  }
}

/// Calms the drawings where the header's text is, by laying its own colour over them.
class _Veil extends StatelessWidget {
  const _Veil(this.look, this.strength, this.begin, this.end);
  final AppLook look;
  final double strength;
  final Alignment begin, end;

  @override
  Widget build(BuildContext context) {
    final color = look.colors.header.first;
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: begin,
          end: end,
          colors: [
            color.withValues(alpha: strength),
            color.withValues(alpha: 0),
          ],
        ),
      ),
    );
  }
}

typedef _FrameOf = ArtFrame Function(Size size);

class _StillPainter extends CustomPainter {
  const _StillPainter(this.art, this.frame, this.place);
  final FestivalArt art;
  final _FrameOf frame;

  /// What [frame] depends on besides the size.
  final (double, double) place;

  @override
  void paint(Canvas canvas, Size size) => art.still(canvas, frame(size));

  @override
  bool shouldRepaint(_StillPainter old) => old.art != art || old.place != place;
}

class _MovingPainter extends CustomPainter {
  _MovingPainter(this.art, this.frame, this.place, this.motion) : super(repaint: motion);
  final FestivalArt art;
  final _FrameOf frame;
  final (double, double) place;
  final Animation<double> motion;

  @override
  void paint(Canvas canvas, Size size) => art.moving(canvas, frame(size), motion.value);

  @override
  bool shouldRepaint(_MovingPainter old) => old.art != art || old.place != place;
}
