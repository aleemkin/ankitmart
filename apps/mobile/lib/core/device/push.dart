import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:get/get.dart' hide Response;

import '../../go.dart';
import '../api/api.dart';
import '../api/resource.dart';
import '../env.dart';
import '../state/store.dart';
import '../widgets/feedback.dart';
import 'native.dart';

/// Where push messages come from, so tests can send their own.
abstract interface class PushSource {
  Future<String?> token();

  /// Ends the token, so what is still sent to it doesn't arrive. The next [token] is a new one.
  Future<void> deleteToken();
  Stream<String> get newTokens;

  /// Messages that arrive while the app is on screen. Android shows the others by itself.
  Stream<RemoteMessage> get received;

  /// Notifications tapped while the app was open in the background.
  Stream<RemoteMessage> get tapped;

  /// The notification that started the app, if one did.
  Future<RemoteMessage?> opening();
}

/// The API sends to registration tokens, not to the Installation IDs that replace them: both sides
/// have to change together.
class _Firebase implements PushSource {
  final _messaging = FirebaseMessaging.instance;

  @override
  // ignore: deprecated_member_use
  Future<String?> token() => _messaging.getToken();
  @override
  // ignore: deprecated_member_use
  Future<void> deleteToken() => _messaging.deleteToken();
  @override
  // ignore: deprecated_member_use
  Stream<String> get newTokens => _messaging.onTokenRefresh;
  @override
  Stream<RemoteMessage> get received => FirebaseMessaging.onMessage;
  @override
  Stream<RemoteMessage> get tapped => FirebaseMessaging.onMessageOpenedApp;
  @override
  Future<RemoteMessage?> opening() => _messaging.getInitialMessage();
}

/// Push notifications about orders. Without a real Firebase project it does nothing.
class Push extends GetxService {
  Push({PushSource? source})
    : _source = source ?? (Env.firebase && Firebase.apps.isNotEmpty ? _Firebase() : null);

  static Push get to => Get.find();

  /// What the API sends only to the admin.
  static const _adminTypes = {'new_order', 'utr_submitted', 'customer_cancelled'};

  /// Kept on the phone while the push token still has to be deleted.
  static const _deleteKey = 'delete_push_token';

  final PushSource? _source;
  final _store = Get.find<Store>();
  final _listeners = <StreamSubscription<Object?>>[];

  /// Which token each login's account already has.
  final _sent = <Api, String>{};
  Future<void> _sending = Future.value();
  Future<void>? _deleting;

  /// Logins whose account no longer has the token.
  final _released = <Api>{};

  /// This install's push token, or null while there is none (no Firebase, or no internet yet).
  String? token;

  /// Goes up with every message that arrives while the app is open, so pages can load again:
  /// `ever(Push.to.received, (_) => orders.load())`.
  final received = 0.obs;

  @override
  void onInit() {
    super.onInit();
    final source = _source;
    if (source == null) return;
    _listeners.addAll([
      source.newTokens.listen((fresh) {
        token = fresh;
        unawaited(_send());
      }, onError: _ignore),
      source.received.listen(_show, onError: _ignore),
      source.tapped.listen(_open, onError: _ignore),
      for (final api in [shopApi, adminApi])
        api.session.loggedIn.listen((loggedIn) {
          final released = _released.remove(api);
          if (loggedIn) return;
          _sent.remove(api);
          if (!released) unawaited(_dropToken().catchError(_ignore));
        }),
      // The token couldn't be sent earlier, such as without internet.
      AppResume.to.count.listen((_) => unawaited(_register(ask: false).catchError(_ignore))),
    ]);
    unawaited(_register(ask: false).catchError(_ignore));
  }

  @override
  void onReady() {
    super.onReady();
    unawaited(
      _source
          ?.opening()
          .then((message) {
            if (message != null) _open(message);
          })
          .catchError(_ignore),
    );
  }

  @override
  void onClose() {
    for (final listener in _listeners) {
      unawaited(listener.cancel());
    }
    super.onClose();
  }

  /// Sends the push token to the account(s) logged in on this phone, and asks to show
  /// notifications. Never throws, and goes on by itself when it takes longer than a login may.
  Future<void> register() async {
    try {
      await _register(ask: true).timeout(const Duration(seconds: 4));
    } catch (error) {
      _ignore(error);
    }
  }

  /// The API took this phone's token from the account, just before its login ends here.
  void released(Api api) => _released.add(api);

  /// A login ended without that, such as a logout offline: the API may go on sending its messages
  /// to this phone. Tried again whenever the app is opened, until it works.
  Future<void> _dropToken() async {
    if (_source == null) return;
    await _store.write(_deleteKey, true);
    await _register(ask: false);
  }

  Future<void> _deleteOld(PushSource source) async {
    if (_store.read(_deleteKey, (json) => json as bool) != true) return;
    try {
      await source.deleteToken();
      token = null;
      _sent.clear();
      await _store.write(_deleteKey, null);
    } catch (error) {
      _ignore(error); // a login that is still active gets its messages all the same
    }
  }

  Iterable<Api> get _loggedIn => [shopApi, adminApi].where((api) => api.session.loggedIn.value);

  Future<void> _register({required bool ask}) async {
    final source = _source;
    if (source == null) return;
    // Asked beside the rest: the token doesn't wait for the answer, nor the answer for the token.
    final asked = ask && _loggedIn.isNotEmpty ? Native.askNotifications() : null;
    try {
      await (_deleting ??= _deleteOld(source).whenComplete(() => _deleting = null));
      if (_loggedIn.isEmpty) return;
      token = await source.token() ?? token;
      await _send();
    } finally {
      await asked;
    }
  }

  /// One after the other, so that a login while the app starts doesn't send the same token twice.
  Future<void> _send() => _sending = _sending.then((_) => _sendToAccounts());

  Future<void> _sendToAccounts() async {
    final current = token;
    if (current == null) return;
    for (final api in _loggedIn.toList()) {
      if (_sent[api] == current) continue;
      try {
        await call(() => _post(api, FcmTokenBody(token: current)));
        if (api.session.loggedIn.value) _sent[api] = current;
      } on ApiProblem catch (problem) {
        _ignore(problem); // tried again when the app is opened next
      }
    }
  }

  Future<Response<Ok>> _post(Api api, FcmTokenBody body) => identical(api, adminApi)
      ? api.adminNotifications.adminFcmTokenPost(fcmTokenBody: body)
      : api.account.meFcmTokenPost(fcmTokenBody: body);

  void _show(RemoteMessage message) {
    received.value++;
    final text = message.notification?.body ?? message.notification?.title;
    if (text == null) return;
    final canOpen = _page(message) != null;
    showMessage(
      text,
      action: canOpen ? 'Open' : null,
      onAction: canOpen ? () => _open(message) : null,
    );
  }

  void _open(RemoteMessage message) => unawaited(_page(message)?.call());

  /// How to open the order a message is about.
  Future<void> Function()? _page(RemoteMessage message) {
    final id = message.data['orderId'];
    if (id is! String || id.isEmpty) return null;
    if (adminApi.session.loggedIn.value) return () => Go.adminOrder(id);
    // One for the admin that arrives after logging out: customers can't open that order.
    return _adminTypes.contains(message.data['type']) ? null : () => Go.order(id);
  }

  static void _ignore(Object error) => debugPrint('Push: ${error.runtimeType}');
}
