import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/app_colors.dart';

/// One tab of a [FloatingNavBar].
class NavTab {
  const NavTab({required this.key, required this.label, required this.icon});
  final Key key;

  /// For screen readers.
  final String label;

  /// Its picture, filled in when it's the open tab.
  final Widget Function(bool shown, Color color) icon;

  static Widget Function(bool shown, Color color) icons(IconData off, IconData on) =>
      (shown, color) => Icon(shown ? on : off, size: 25, color: color);
}

/// The tabs in a small frosted pill that floats over the page, as on an iPhone. A tab opens
/// with a tap, or by sliding a finger along the bar and letting go on it. It shows only icons;
/// screen readers get each tab's name.
class FloatingNavBar extends StatefulWidget {
  const FloatingNavBar({
    super.key,
    required this.tabs,
    required this.current,
    required this.onSelected,
  });

  final List<NavTab> tabs;
  final int current;
  final ValueChanged<int> onSelected;

  @override
  State<FloatingNavBar> createState() => _FloatingNavBarState();
}

class _FloatingNavBarState extends State<FloatingNavBar> {
  static const _height = 54.0, _width = 288.0, _inset = 4.0;
  static const _shape = BorderRadius.all(Radius.circular(_height / 2));

  List<NavTab> get _tabs => widget.tabs;

  /// Where the finger holds the highlight, from 0 (the first tab) to the last tab's index. Null
  /// while no finger slides.
  double? _held;

  int get _shown => _held?.round() ?? widget.current;

  void _slide(double x, double width) {
    final tab = (width - 2 * _inset) / _tabs.length;
    final before = _shown;
    setState(() => _held = ((x - _inset) / tab - 0.5).clamp(0, _tabs.length - 1).toDouble());
    if (_shown != before) HapticFeedback.selectionClick();
  }

  void _letGo() {
    final chosen = _shown;
    setState(() => _held = null);
    if (chosen != widget.current) widget.onSelected(chosen);
  }

  void _tap(int tab) {
    if (tab != widget.current) HapticFeedback.selectionClick();
    widget.onSelected(tab);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 10),
        child: Center(
          heightFactor: 1,
          child: Container(
            height: _height,
            constraints: const BoxConstraints(maxWidth: _width),
            decoration: const BoxDecoration(
              borderRadius: _shape,
              // Only around the pill: under it, the shadow would show through and make it grey.
              boxShadow: [
                BoxShadow(color: Color(0x2E000000), blurRadius: 18, blurStyle: BlurStyle.outer),
              ],
            ),
            child: ClipRRect(
              borderRadius: _shape,
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
                child: ColoredBox(
                  color: c.card.withValues(alpha: 0.84),
                  child: LayoutBuilder(
                    builder: (context, box) => GestureDetector(
                      excludeFromSemantics: true, // each tab has its own button
                      onHorizontalDragStart: (drag) => _slide(drag.localPosition.dx, box.maxWidth),
                      onHorizontalDragUpdate: (drag) => _slide(drag.localPosition.dx, box.maxWidth),
                      onHorizontalDragEnd: (_) => _letGo(),
                      onHorizontalDragCancel: () => setState(() => _held = null),
                      child: Padding(padding: const EdgeInsets.all(_inset), child: _content(c)),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _content(AppColors c) => Stack(
    children: [
      AnimatedAlign(
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : Duration(milliseconds: _held == null ? 280 : 90),
        curve: Curves.easeOutCubic,
        alignment: Alignment(2 * (_held ?? widget.current) / (_tabs.length - 1) - 1, 0),
        child: FractionallySizedBox(
          widthFactor: 1 / _tabs.length,
          heightFactor: 1,
          child: DecoratedBox(
            decoration: ShapeDecoration(
              // The theme's light shade, a little deeper so it shows on white.
              color: Color.lerp(c.soft, c.primary, 0.12),
              shape: const StadiumBorder(),
            ),
          ),
        ),
      ),
      Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (index, tab) in _tabs.indexed)
            Expanded(
              child: Semantics(
                key: tab.key,
                container: true,
                button: true,
                selected: index == widget.current,
                label: tab.label,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => _tap(index),
                  child: Center(
                    child: tab.icon(index == _shown, index == _shown ? c.onSoft : c.ink2),
                  ),
                ),
              ),
            ),
        ],
      ),
    ],
  );
}
