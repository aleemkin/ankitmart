import 'dart:async';

import 'package:flutter/widgets.dart';

/// One clock for all decorations, 30 times a second. A Ticker would make the phone draw the whole
/// screen 60 times or more; half of that is enough for things that sway, and because all of them
/// move in the same frame, two decorations cost no more frames than one.
class _Clock with ChangeNotifier, WidgetsBindingObserver {
  static final instance = _Clock();
  static const step = Duration(milliseconds: 33);

  Timer? _timer;
  bool _watching = false;

  @override
  void addListener(VoidCallback listener) {
    super.addListener(listener);
    if (!_watching) WidgetsBinding.instance.addObserver(this);
    _watching = true;
    _run(WidgetsBinding.instance.lifecycleState ?? AppLifecycleState.resumed);
  }

  @override
  void removeListener(VoidCallback listener) {
    super.removeListener(listener);
    if (hasListeners) return;
    _timer?.cancel();
    _timer = null;
    if (_watching) WidgetsBinding.instance.removeObserver(this);
    _watching = false;
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) => _run(state);

  void _run(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _timer ??= Timer.periodic(step, (_) => notifyListeners());
    } else {
      _timer?.cancel();
      _timer = null;
    }
  }
}

/// Gives a decoration its time: [loop] runs from 0 to 1 in [period] and starts again. It stands still
/// when the phone's animations are off, and while its page is hidden (TickerMode).
mixin LoopState<T extends StatefulWidget> on State<T> {
  Duration get period;

  /// Whether it moves at all.
  bool get moves => true;

  /// Where it stands when it doesn't move.
  double get rest => 0;

  late final loop = ValueNotifier<double>(rest);
  bool _on = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _play();
  }

  @override
  void didUpdateWidget(T oldWidget) {
    super.didUpdateWidget(oldWidget);
    _play();
  }

  void _play() {
    final still = !moves || MediaQuery.disableAnimationsOf(context);
    final on = !still && TickerMode.valuesOf(context).enabled;
    if (still) loop.value = rest;
    if (on == _on) return;
    _on = on;
    on ? _Clock.instance.addListener(_step) : _Clock.instance.removeListener(_step);
  }

  void _step() =>
      loop.value = (loop.value + _Clock.step.inMicroseconds / period.inMicroseconds) % 1;

  @override
  void dispose() {
    if (_on) _Clock.instance.removeListener(_step);
    loop.dispose();
    super.dispose();
  }
}
