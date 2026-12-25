import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import '../../../core/api/resource.dart';

/// Calls [onTick] every so often, but only while its page is the one on screen and the app is
/// open. It also calls it at once when the customer comes back to the page or to the app.
class Polling extends StatefulWidget {
  const Polling({
    super.key,
    required this.every,
    required this.onTick,
    required this.child,
    this.active,
  });

  final Duration every;
  final VoidCallback onTick;

  /// Whether the timer still has something to wait for. Coming back always counts.
  final bool Function()? active;
  final Widget child;

  @override
  State<Polling> createState() => _PollingState();
}

class _PollingState extends State<Polling> {
  late final Timer _timer;
  late final Worker _resumed;
  bool? _onScreen;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(widget.every, (_) {
      final state = WidgetsBinding.instance.lifecycleState;
      final open = state == null || state == AppLifecycleState.resumed;
      if (open && (widget.active?.call() ?? true)) _tick();
    });
    _resumed = ever(AppResume.to.count, (_) => _tick());
  }

  void _tick() {
    if (mounted && (_onScreen ?? false)) widget.onTick();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final before = _onScreen;
    _onScreen = ModalRoute.of(context)?.isCurrent ?? true;
    // After this frame: it changes what other widgets show, which isn't allowed while building.
    if (before == false && _onScreen!) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _tick());
    }
  }

  @override
  void dispose() {
    _timer.cancel();
    _resumed.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
