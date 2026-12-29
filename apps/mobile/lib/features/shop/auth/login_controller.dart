import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/login.dart';
import '../../../core/state/shop.dart';
import '../account/forget_customer.dart';
import '../account/rules.dart';
import 'phone_auth.dart';

enum LoginStep { phone, code, name }

/// The steps of logging in: the number, the code from the SMS, and a new customer's name.
class LoginController extends GetxController {
  LoginController(this._auth, {required this.onDone});

  static const _resendAfter = 30;
  final PhoneAuth _auth;

  /// Called once the customer is logged in and has given their name.
  final VoidCallback onDone;

  final phone = TextEditingController();
  final code = TextEditingController();
  final name = TextEditingController();
  final step = LoginStep.phone.obs;
  final error = Rxn<String>();
  final blocked = false.obs;
  final busy = false.obs;
  final resendIn = 0.obs;

  bool get ready => _auth.ready;

  SentCode? _sent;

  /// The last code sent, also by a login page that has closed. Within a minute, Firebase answers the
  /// same number with that old code, and no SMS, unless it gets this resend token.
  static ({String phone, int? resendToken, DateTime at})? _last;
  Timer? _timer;

  /// A proof Android got without the customer typing the code.
  PhoneProof? _automatic;

  /// The code works only once: kept, so logging in can be tried again if the API fails after it.
  String? _idToken;

  /// Counts the codes asked for, so a late answer about an earlier one is ignored.
  int _attempt = 0;

  @override
  void onClose() {
    _timer?.cancel();
    phone.dispose();
    code.dispose();
    name.dispose();
    super.onClose();
  }

  void clearError() {
    error.value = null;
    blocked.value = false;
  }

  Future<void> send() async {
    if (busy.value || !ready) return;
    if (!Rules.isMobile(phone.text)) {
      error.value = 'Enter a valid 10-digit mobile number';
      return;
    }
    busy.value = true;
    clearError();
    final mine = ++_attempt;
    _automatic = null;
    try {
      final sent = await _sendCode(mine);
      if (isClosed) return;
      _idToken = null;
      if (sent != null) {
        _sent = sent;
        _last = (phone: phone.text, resendToken: sent.resendToken, at: DateTime.now());
        code.clear();
        step.value = LoginStep.code;
        _countDown();
      }
    } on OtpProblem catch (problem) {
      if (!isClosed) error.value = problem.message;
    } finally {
      busy.value = false;
    }
    if (_automatic case final proof? when !isClosed) await _login(proof);
  }

  Future<SentCode?> _sendCode(int attempt) async {
    Future<SentCode?> ask(int? token) => _auth.sendCode(
      '+91${phone.text}',
      resendToken: token,
      onVerified: (proof) => _verified(attempt, proof),
    );
    final last = _last;
    final recent =
        _sent == null &&
        last?.resendToken != null &&
        last!.phone == phone.text &&
        DateTime.now().difference(last.at) < const Duration(seconds: 60);
    if (!recent) return ask(_sent?.resendToken);
    try {
      return await ask(last.resendToken);
    } on OtpProblem {
      _last = null;
      if (isClosed) rethrow;
      return ask(null);
    }
  }

  void _verified(int attempt, PhoneProof proof) {
    if (isClosed || attempt != _attempt || step.value == LoginStep.name) return;
    _automatic = proof;
    // While the code is being sent, `send` goes on with it.
    if (!busy.value) unawaited(_login(proof));
  }

  void changeNumber() {
    _attempt++;
    _automatic = null;
    _idToken = null;
    _sent = null; // its resend token belongs to the old number
    _timer?.cancel();
    resendIn.value = 0;
    step.value = LoginStep.phone;
    code.clear();
    clearError();
  }

  Future<void> verify() async {
    final sent = _sent;
    if (sent == null || code.text.length != 6) return;
    await _login(() => _auth.confirm(sent, code.text));
  }

  Future<void> _login(PhoneProof proof) async {
    if (busy.value || isClosed) return;
    busy.value = true;
    _automatic = null;
    clearError();
    try {
      final idToken = _idToken ??= await proof();
      final body = FirebaseLoginBody(idToken: idToken, client: ClientKind.app);
      final session = await call(() => shopApi.auth.authFirebasePost(firebaseLoginBody: body));
      if (isClosed) return; // they left before it was done, so they stay logged out
      rememberCustomer(session.user.id); // first: pages start asking once someone is logged in
      await signInCustomer(session);
      Shop.to.me.set(session.user);
      if (isClosed) return;
      if (session.needsName) {
        step.value = LoginStep.name;
      } else {
        onDone();
      }
    } on OtpProblem catch (problem) {
      if (isClosed) return;
      error.value = problem.message;
      code.clear();
    } on ApiProblem catch (problem) {
      if (isClosed) return;
      error.value = problem.message;
      blocked.value = problem.code == ErrorCode.ACCOUNT_BLOCKED;
      // The API was down or busy: "Log in" sends the same proof again.
      if (problem.isOffline || problem.status == 429 || problem.status >= 500) return;
      _idToken = null;
      code.clear();
    } finally {
      busy.value = false;
    }
  }

  Future<void> saveName() async {
    if (busy.value) return;
    error.value = Rules.name(name.text);
    if (error.value != null) return;
    busy.value = true;
    try {
      final body = UpdateMeBody(name: name.text.trim());
      Shop.to.me.set(await call(() => shopApi.account.mePatch(updateMeBody: body)));
      if (!isClosed) onDone();
    } on ApiProblem catch (problem) {
      if (!isClosed) error.value = problem.issue('name') ?? problem.message;
    } finally {
      busy.value = false;
    }
  }

  void _countDown() {
    _timer?.cancel();
    resendIn.value = _resendAfter;
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (--resendIn.value <= 0) timer.cancel();
    });
  }
}
