import 'dart:async';

import 'package:get/get.dart';

import '../format.dart';
import '../resource.dart';
import '../store.dart';
import 'app_theme.dart';
import 'festivals.dart';

/// Which look the app wears. By itself it follows the festival calendar; the customer can also pick
/// one in Account → App theme, which stays until they change it.
class LookController extends GetxService {
  LookController(this._store, {DateTime Function()? now}) : _now = now ?? DateTime.now;

  static LookController get to => Get.find();
  static const _key = 'look';

  final Store _store;
  final DateTime Function() _now;

  /// The customer's own choice, or null to follow the festivals.
  final choice = Rxn<AppLook>();
  final look = AppLook.classic.obs;

  /// What the festival calendar says for today.
  AppLook get today => lookFor(toIndia(_now()));

  /// The festival after that, or null when the calendar has no more.
  FestivalDays? get next => nextFestival(toIndia(_now()));

  @override
  void onInit() {
    super.onInit();
    choice.value = _store.read(_key, (json) => AppLook.values.asNameMap()[json as String]);
    look.value = choice.value ?? today;
    // The app may have been in the background since before the festival.
    ever(AppResume.to.count, (_) => _apply());
  }

  void choose(AppLook? look) {
    choice.value = look;
    unawaited(_store.write(_key, look?.name));
    _apply();
  }

  void _apply() {
    final next = choice.value ?? today;
    if (next == look.value) return;
    look.value = next;
    Get.changeTheme(buildTheme(next.colors));
  }
}
