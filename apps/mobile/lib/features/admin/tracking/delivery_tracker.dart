import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:dio/dio.dart';
import 'package:flutter/material.dart' show Icons;
import 'package:get/get.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/widgets/feedback.dart';
import 'location_source.dart';

enum Sharing { off, starting, on, stopping }

/// What keeps a position from being sent just now. Sharing goes on by itself afterwards.
enum SharingTrouble { noAnswer, locationOff }

/// The phone settings that solve what a [SharingNote] says.
enum SharingFix { app, location }

/// Why sharing didn't start, or stopped by itself. It stays on screen until it's closed, because
/// the phone may be in a pocket when it happens.
typedef SharingNote = ({String text, SharingFix? fix});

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

  bool get isActive => state.value == Sharing.starting || state.value == Sharing.on;

  @override
  void onInit() {
    super.onInit();
    _session = ever(adminApi.session.loggedIn, (loggedIn) {
      if (!loggedIn && isActive) {
        _end(_loggedOut);
      }
    });
    // Only once the app is on screen: Android may refuse to start the location service before.
    _resumed = ever(AppResume.to.count, (_) {
      final waiting = trouble.value == SharingTrouble.locationOff;
      if (waiting && (_gpsOnly || position.value == null)) unawaited(_listenToGps());
    });
  }

  @override
  void onClose() {
    _session?.dispose();
    _resumed?.dispose();
    _close();
    super.onClose();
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

    final blocked = switch (await _location.access(ask: true)) {
      LocationAccess.ready => null,
      LocationAccess.off => (
        text: "Your phone's location is off. Turn it on, then tap Start delivery again.",
        fix: SharingFix.location,
      ),
      LocationAccess.denied => (
        text: 'To share where you are, allow AnkitMart to use your location.',
        fix: null,
      ),
      LocationAccess.deniedForever => (
        text: "AnkitMart isn't allowed to use your location. Allow it in the app's settings.",
        fix: SharingFix.app,
      ),
    };
    if (run != _run) return;
    if (blocked != null) return _end(blocked);

    // Sharing works without it, but then Android hides the "Sharing location" notification.
    await _location.askNotifications();
    if (run != _run) return;

    _listen();
    _timer = Timer.periodic(interval, (_) => _sendLatest());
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

  void _listen() => _positions = _location
      .positions(gpsOnly: _gpsOnly)
      .listen(_moved, onError: _failed, onDone: _lost);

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
    if (trouble.value == SharingTrouble.locationOff) trouble.value = null;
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

  /// While the location is off, the last position may be wrong.
  bool get _canSend => position.value != null && trouble.value != SharingTrouble.locationOff;

  void _sendLatest() {
    if (_sending != null) return;
    _sending = (_canSend ? _send() : _checkOrders()).whenComplete(() => _sending = null);
  }

  /// Without a position to send, the API can't say that all deliveries are done, so this asks.
  Future<void> _checkOrders() async {
    final run = _run;
    try {
      final page = await call(
        () => adminApi.adminOrders.adminOrdersGet(status: OrderStatus.outForDelivery),
      );
      if (run != _run) return;
      // Not awaited: stopping waits for this request to end.
      if (page.items.isEmpty) return unawaited(_stopBecause(_noOrders));
    } on ApiProblem catch (problem) {
      if (run != _run) return;
      if (problem.status == 401 || problem.status == 403) return _end(_loggedOut);
    }
    if (_canSend) await _send(); // the first position came meanwhile
  }

  static const SharingNote _loggedOut = (
    text: 'Your admin login ended, so sharing stopped.',
    fix: null,
  );

  String get _noOrders => _accepted
      ? 'All deliveries are done, so sharing stopped.'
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
      _accepted = true;
      state.value = Sharing.on;
      lastSent.value = DateTime.now();
      if (trouble.value == SharingTrouble.noAnswer) trouble.value = null;
    } on ApiProblem catch (problem) {
      if (run != _run) return;
      if (problem.code == ErrorCode.SHARING_ELSEWHERE) return _elsewhere(run);
      if (problem.status == 401 || problem.status == 403) {
        return _end(_loggedOut);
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
    message: 'Another phone is already sharing. Use this phone instead?',
    confirm: 'Use this phone',
    cancel: 'No',
  );
}
