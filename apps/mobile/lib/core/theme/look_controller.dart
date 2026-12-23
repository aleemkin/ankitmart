import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import '../format.dart';
import '../store.dart';
import 'app_theme.dart';
import 'art/sprites.dart';
import 'festivals.dart';

/// Which look the app wears. The admin chooses it on the website (Settings → App theme): one look,
/// or "auto", which follows the festival calendar. Customers can't change it.
///
/// The app never waits for that choice. It opens at once with the one it saved last time, while the
/// shop's settings are on their way. A new choice is saved, and put on only while nobody sees it:
/// behind the opening, or after the app was left. So the colours never change in someone's hands.
class LookController extends GetxService with WidgetsBindingObserver {
  LookController(this._store, {DateTime Function()? now}) : _now = now ?? DateTime.now;

  static LookController get to => Get.find();
  static const _key = 'app_theme';

  final Store _store;
  final DateTime Function() _now;
  final look = AppLook.classic.obs;

  /// The admin's choice, as the API names it.
  late String _chosen;

  /// Nobody sees the app's pages now.
  bool _hidden = true;

  /// The look that should be on.
  AppLook get _wanted => AppLook.values.asNameMap()[_chosen] ?? lookFor(toIndia(_now()));

  @override
  void onInit() {
    super.onInit();
    _chosen = _store.read(_key, (json) => json as String) ?? AppTheme.auto.name;
    look.value = _wanted;
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void onClose() {
    WidgetsBinding.instance.removeObserver(this);
    super.onClose();
  }

  /// The settings arrived from the API.
  void choose(AppTheme theme) {
    // A theme that's newer than this version of the app: keep what there is.
    if (theme == AppTheme.unknownDefaultOpenApi || theme.name == _chosen) return;
    _chosen = theme.name;
    unawaited(_store.write(_key, _chosen));
    if (_hidden) _wear();
  }

  /// The opening is about to show the page behind it.
  void shown() => _hidden = false;

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) {
      _hidden = true;
      _wear();
    } else if (state == AppLifecycleState.resumed) {
      _hidden = false;
    }
  }

  void _wear() {
    final next = _wanted;
    if (next == look.value) return;
    look.value = next;
    Sprites.clear();
    Get.changeTheme(buildTheme(next.colors));
  }
}
