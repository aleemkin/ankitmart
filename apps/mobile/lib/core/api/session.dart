import 'dart:async';
import 'dart:convert';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:get/get.dart';

import '../../go.dart';
import '../widgets/feedback.dart';
import 'api.dart';

/// One login on this phone: the customer's or the admin's. Both tokens are kept in secure storage,
/// so the app opens logged in, also without internet. The API decides later if it's still valid.
class Session {
  Session._(this._key, this._refreshPath, this._storage, this._dio, {this._onEnded});

  Session.customer({FlutterSecureStorage storage = const FlutterSecureStorage(), Dio? dio})
    : this._('customer_session', '/auth/refresh', storage, dio, onEnded: _askToLogIn);

  /// AdminHome says it when the admin's login ends.
  Session.admin({FlutterSecureStorage storage = const FlutterSecureStorage(), Dio? dio})
    : this._('admin_session', '/admin/auth/refresh', storage, dio);

  final String _key;
  final String _refreshPath;
  final FlutterSecureStorage _storage;
  final Dio? _dio;
  final void Function(Session)? _onEnded;

  String? _access;
  String? _refresh;
  Future<bool>? _refreshing;

  /// Whether someone is logged in. Widgets can watch it with Obx.
  final loggedIn = false.obs;

  /// The last login ended without logging out: it expired, or the shop blocked the customer.
  final endedByItself = false.obs;

  static const endedText = "You've been logged out. Please log in again.";

  String? get accessToken => _access;
  String? get refreshToken => _refresh;

  /// Reads the saved login. Call it once, before the first screen.
  Future<void> restore() async {
    try {
      final saved = await _storage.read(key: _key);
      if (saved == null) return;
      final tokens = jsonDecode(saved) as Map<String, dynamic>;
      _access = tokens['access'] as String?;
      _refresh = tokens['refresh'] as String?;
      loggedIn.value = _refresh != null;
    } catch (error) {
      // The phone's key store was reset, or the saved text is damaged: log in again.
      debugPrint('Could not read $_key: ${error.runtimeType}');
      await _erase();
    }
  }

  /// Keeps a new login, or a new access token of the same login.
  Future<void> signIn({required String accessToken, String? refreshToken}) async {
    _access = accessToken;
    _refresh = refreshToken ?? _refresh;
    endedByItself.value = false;
    loggedIn.value = true;
    try {
      await _storage.write(key: _key, value: jsonEncode({'access': _access, 'refresh': _refresh}));
    } catch (error) {
      debugPrint('Could not save $_key: ${error.runtimeType}'); // lasts until the app is closed
    }
  }

  /// Forgets the login on this phone.
  Future<void> clear() async {
    _access = null;
    _refresh = null;
    endedByItself.value = false;
    loggedIn.value = false;
    await _erase();
  }

  /// A page that was open stays, so what was typed there is still there after logging in again.
  static void _askToLogIn(Session session) {
    // Later than the page's own message about the refused request, which this one replaces.
    Timer.run(() {
      // In admin mode the customer's login doesn't matter. Their next login page still says it.
      if (session.endedByItself.value && !adminApi.session.loggedIn.value) {
        showMessage(endedText, action: 'Log in', onAction: Go.login);
      }
    });
  }

  Future<void> _erase() async {
    try {
      await _storage.delete(key: _key);
    } catch (_) {}
  }

  /// Gets a new access token. Requests that fail at the same moment share one refresh.
  /// False: the login is over. Throws an [ApiProblem] when the API can't be asked.
  Future<bool> refresh() => _refreshing ??= _doRefresh().whenComplete(() => _refreshing = null);

  Future<bool> _doRefresh() async {
    final token = _refresh;
    if (token == null) return false;
    try {
      final response = await (_dio ?? Api.newDio()).post<Map<String, dynamic>>(
        _refreshPath,
        data: SessionBody(client: ClientKind.app, refreshToken: token).toJson(),
      );
      if (_refresh != token) return false; // logged out meanwhile
      final access = AccessToken.fromJson(response.data!);
      await signIn(accessToken: access.accessToken, refreshToken: access.refreshToken);
      return true;
    } on DioException catch (error) {
      final status = error.response?.statusCode;
      if (status == 401 || status == 403) {
        if (_refresh == token) {
          await clear();
          endedByItself.value = true;
          _onEnded?.call(this);
        }
        return false;
      }
      // Offline, or the API is down or busy, which says nothing about the login: keep it.
      throw ApiProblem.offline;
    }
  }
}
