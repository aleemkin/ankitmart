import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:dio/dio.dart';
import 'package:flutter/material.dart' show Icons;
import 'package:get/get.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/store.dart';
import '../../../core/widgets/feedback.dart';
import 'location_source.dart';
import 'sharing_state.dart';

export 'sharing_state.dart';

/// Shares the admin's position while delivering. One phone shares at a time; the API decides which.
class DeliveryTracker extends GetxService {
  DeliveryTracker({LocationSource? location, Future<bool> Function()? askTakeOver})
    : _location = location ?? LocationSource.to,
      _askTakeOver = askTakeOver ?? _takeOverDialog;

  static DeliveryTracker get to => Get.isRegistered<DeliveryTracker>()
      ? Get.find()
      : Get.put(DeliveryTracker(), permanent: true);

  /// Also sent again while the phone stands still: the API drops a phone that is silent for 5
  /// minutes.
  static const interval = Duration(seconds: 20);

  /// Turns of [interval] without a new position from the phone, after which the last one isn't sent
  /// any more: customers would see an old place marked as new. They normally come every 10 seconds,
  /// also standing still.
  static const _silentTurns = 6;

  /// Kept on the phone while it's sharing, to notice that Android closed the app meanwhile.
  static const _sharingKey = 'sharing_location';

  final _store = Get.find<Store>();
  final LocationSource _location;
  final Future<bool> Function() _askTakeOver;

  final state = Sharing.off.obs;
  final trouble = Rxn<SharingTrouble>();
  final note = Rxn<SharingNote>();
  final lastSent = Rxn<DateTime>();
  final position = Rxn<LatLng>();

  StreamSubscription<LatLng>? _positions;
  Timer? _timer;
  Worker? _session, _resumed;
  Future<void>? _sending;
  Future<void>? _stopping;
  CancelToken? _request;

  /// Goes up whenever sharing ends, so answers that come later are ignored.
  int _run = 0;

  /// The API took a position from this phone, so "sharing elsewhere" means it was replaced.
  bool _accepted = false;

  /// Positions come without Google's location service. See [_listenToGps].
  bool _gpsOnly = false;

  /// Turns since the phone last said where it is.
  int _silent = 0;

  bool get isActive => state.value == Sharing.starting || state.value == Sharing.on;

  @override
  void onInit() {
    super.onInit();
    _session = ever(adminApi.session.loggedIn, (loggedIn) {
      if (loggedIn) {
        note.value = null; // it was about the login before
        return;
      }
      if (isActive) _end(loginEnded);
      // The API ends the sharing with the login, so the next one has nothing to hear about it.
      unawaited(_store.write(_sharingKey, null));
    });
    // Only once the app is on screen: Android may refuse to start the location service before.
    _resumed = ever(AppResume.to.count, (_) {
      final waiting = trouble.value == SharingTrouble.locationOff;
      if (waiting && (_gpsOnly || position.value == null)) unawaited(_listenToGps());
      unawaited(_afterClosing());
    });
    unawaited(_afterClosing());
  }

  @override
  void onClose() {
    _session?.dispose();
    _resumed?.dispose();
    _close();
    super.onClose();
  }

  /// Sharing ends with the app, also when Android closes it in the middle of a round. Then this says
  /// so, and takes the old position away from the customers. Tried again until the API answers.
  Future<void> _afterClosing() async {
    if (!adminApi.session.loggedIn.value) return;
    if (state.value != Sharing.off || _store.read(_sharingKey, (json) => json) == null) return;
    try {
      await call(adminApi.adminDelivery.adminLocationDelete);
      final delivering = await _anyOut();
      if (state.value != Sharing.off) return; // started again meanwhile
      await _store.write(_sharingKey, null);
      if (delivering) {
        note.value ??= (
          text: 'Sharing stopped because the app was closed. Tap Start delivery to go on.',
          fix: null,
        );
      }
    } on ApiProblem catch (_) {}
  }

  /// "Start delivery". Has to be tapped on screen: Android starts the location service only then.
  Future<void> start() async {
    if (state.value != Sharing.off) return;
    state.value = Sharing.starting;
    note.value = null;
    lastSent.value = null;
    _accepted = false;
    _gpsOnly = false;
    final run = _run;

    // Without an order out for delivery the API ends the sharing at once, so nothing is asked then.
    // If this can't be found out quickly, the API says it later.
    try {
      final any = await _anyOut().timeout(const Duration(seconds: 3));
      if (run != _run) return;
      if (!any) return _end((text: _noOrders, fix: null));
    } catch (_) {
      if (run != _run) return;
    }

    final blocked = whyBlocked(await _location.access(ask: true));
    if (run != _run) return;
    if (blocked != null) return _end(blocked);

    // Sharing works without it, but then Android hides the "Sharing location" notification.
    await _location.askNotifications();
    if (run != _run) return;

    _listen();
    _timer = Timer.periodic(interval, (_) => _turn());
    if (!await _location.isPrecise() && run == _run) {
      note.value = (
        text: 'Customers see only roughly where you are. Allow precise location in the settings.',
        fix: SharingFix.app,
      );
    }
  }

  /// "Stop". Always ends sharing on this phone, even if the API can't be told.
  Future<void> stop() => _stopping ??= (isActive ? _stop() : Future<void>.value()).whenComplete(
    () => _stopping = null,
  );

  Future<void> _stop() async {
    final sending = _sending;
    final request = _request;
    _close();
    state.value = Sharing.stopping;
    note.value = null;
    // A position still on its way would switch sharing on again after the API was told to stop.
    if (sending != null) {
      await sending.timeout(const Duration(seconds: 4), onTimeout: () => request?.cancel());
    }
    if (request != null && adminApi.session.loggedIn.value) {
      try {
        await call(adminApi.adminDelivery.adminLocationDelete).timeout(const Duration(seconds: 6));
      } catch (_) {
        note.value = (
          text:
              "Sharing stopped, but AnkitMart couldn't be told. Customers may see your last "
              'position for up to 5 minutes.',
          fix: null,
        );
      }
    }
    state.value = Sharing.off;
  }

  void _listen() {
    _silent = 0;
    _positions = _location
        .positions(gpsOnly: _gpsOnly)
        .listen(_moved, onError: _failed, onDone: _lost);
  }

  /// Google's location service says "off" and gives up when only its own "Location Accuracy" is
  /// off. The phone's GPS works then, but has to be asked again each time the location was off.
  Future<void> _listenToGps() async {
    final run = _run;
    final access = await _location.access(ask: false);
    if (run != _run || access != LocationAccess.ready) return;
    if (trouble.value != SharingTrouble.locationOff) return; // solved meanwhile
    unawaited(_positions?.cancel());
    _gpsOnly = true;
    trouble.value = null;
    _listen();
  }

  void _moved(LatLng at) {
    final first = position.value == null;
    position.value = at;
    _silent = 0;
    if (trouble.value != SharingTrouble.noAnswer) trouble.value = null;
    if (first) _sendLatest();
  }

  void _failed(Object error) {
    // Anything else is one position that couldn't be found. The next one may be.
    if (error is! LocationSwitchedOff) return;
    trouble.value = SharingTrouble.locationOff;
    if (!_gpsOnly && position.value == null) unawaited(_listenToGps());
  }

  Future<void> _lost() => _stopBecause('Android stopped the sharing. Tap Start delivery again.');

  Future<void> _stopBecause(String text) async {
    await stop();
    note.value ??= (text: text, fix: null);
  }

  void _turn() {
    if (++_silent >= _silentTurns && trouble.value != SharingTrouble.locationOff) {
      trouble.value = SharingTrouble.noPosition;
    }
    _sendLatest();
  }

  /// Whether [position] is where the phone is now. While the location is off, or the phone doesn't
  /// say where it is, the last one may be wrong.
  bool get knowsPosition =>
      position.value != null &&
      trouble.value != SharingTrouble.locationOff &&
      trouble.value != SharingTrouble.noPosition;

  void _sendLatest() {
    if (_sending != null) return;
    _sending = (knowsPosition ? _send() : _checkOrders()).whenComplete(() => _sending = null);
  }

  static Future<bool> _anyOut() async =>
      (await call(() => adminApi.adminOrders.adminOrdersGet(status: OrderStatus.outForDelivery)))
          .items
          .isNotEmpty;

  /// Without a position to send, the API can't say that no order is out any more, so this asks.
  Future<void> _checkOrders() async {
    final run = _run;
    try {
      final any = await _anyOut();
      if (run != _run) return;
      // Not awaited: stopping waits for this request to end.
      if (!any) return unawaited(_stopBecause(_noOrders));
    } on ApiProblem catch (problem) {
      if (run != _run) return;
      if (problem.status == 401 || problem.status == 403) return _end(loginEnded);
    }
    if (knowsPosition) await _send(); // the first position came meanwhile
  }

  String get _noOrders => _accepted
      ? 'No order is out for delivery any more, so sharing stopped.'
      : 'No order is out for delivery. Mark one "Out for delivery", then start again.';

  Future<void> _send({bool takeOver = false}) async {
    final run = _run;
    final at = position.value!;
    final request = _request = CancelToken();
    try {
      final result = await call(
        () => adminApi.adminDelivery.adminLocationPost(
          adminLocationBody: AdminLocationBody(
            lat: at.latitude,
            lng: at.longitude,
            takeOver: takeOver ? true : null,
          ),
          cancelToken: request,
        ),
      );
      if (run != _run) return;
      if (!result.keepSharing) {
        return _end((text: _noOrders, fix: null));
      }
      if (!_accepted) unawaited(_store.write(_sharingKey, true));
      _accepted = true;
      state.value = Sharing.on;
      lastSent.value = DateTime.now();
      if (trouble.value == SharingTrouble.noAnswer) trouble.value = null;
    } on ApiProblem catch (problem) {
      if (run != _run) return;
      if (problem.code == ErrorCode.SHARING_ELSEWHERE) return _elsewhere(run);
      if (problem.status == 401 || problem.status == 403) {
        return _end(loginEnded);
      }
      trouble.value ??= SharingTrouble.noAnswer; // the timer tries again
    }
  }

  /// Another phone is sharing. Taking over is only ever the admin's own choice, for one position.
  Future<void> _elsewhere(int run) async {
    if (_accepted) {
      return _end((text: 'Another phone is sharing now, so this one stopped.', fix: null));
    }
    final yes = await _askTakeOver();
    if (run != _run) return;
    if (!yes) return _end(null);
    await _send(takeOver: true);
  }

  void _end(SharingNote? why) {
    _close();
    note.value = why;
    state.value = Sharing.off;
  }

  void _close() {
    _run++;
    if (_accepted) unawaited(_store.write(_sharingKey, null));
    _timer?.cancel();
    unawaited(_positions?.cancel());
    _positions = null;
    _request = null;
    position.value = null;
    trouble.value = null;
  }

  static Future<bool> _takeOverDialog() => confirmDialog(
    icon: Icons.phonelink_ring_rounded,
    title: 'Another phone is already sharing',
    message: 'Use this phone instead? The other one stops sharing, and customers see where this phone is.',
    confirm: 'Use this phone',
  );
}
