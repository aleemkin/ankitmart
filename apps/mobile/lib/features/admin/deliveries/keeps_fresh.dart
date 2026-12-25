import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../../core/api/resource.dart';
import '../../../core/device/push.dart';
import '../../../core/state/watches.dart';

/// Loads a page's orders again every 30 seconds while the app is on screen, when the admin comes
/// back to it, and when a push message says something happened.
mixin KeepsFresh on Watches {
  static const every = Duration(seconds: 30);

  Timer? _timer;

  void refreshNow();

  @override
  void onInit() {
    super.onInit();
    _timer = Timer.periodic(every, (_) {
      final state = WidgetsBinding.instance.lifecycleState;
      if (state == null || state == AppLifecycleState.resumed) refreshNow();
    });
    follow(AppResume.to.count, (_) => refreshNow());
    follow(Push.to.received, (_) => refreshNow());
  }

  @override
  void onClose() {
    _timer?.cancel();
    super.onClose();
  }
}
