import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';

/// Something went wrong with the code, with a message that can be shown as it is.
class OtpProblem implements Exception {
  const OtpProblem(this.message);
  final String message;
}

/// A code on its way by SMS.
typedef SentCode = ({String verificationId, int? resendToken});

/// Gets the proof that the customer owns the number: the ID token the API takes once.
typedef PhoneProof = Future<String> Function();

/// Firebase phone login. Firebase only proves the phone number; the API keeps the login, so
/// Firebase's own login is ended at once. Throws only [OtpProblem].
class PhoneAuth {
  const PhoneAuth();

  /// False when Firebase didn't start with the app.
  bool get ready => Firebase.apps.isNotEmpty;

  /// Sends a code. Android can prove the number by itself, by reading the SMS or without one:
  /// then [onVerified] is called, also after this returned. Returns null when no code was needed.
  Future<SentCode?> sendCode(
    String phone, {
    int? resendToken,
    required void Function(PhoneProof proof) onVerified,
  }) async {
    final done = Completer<SentCode?>();
    try {
      final asked = FirebaseAuth.instance.verifyPhoneNumber(
        phoneNumber: phone,
        forceResendingToken: resendToken,
        timeout: const Duration(seconds: 60),
        verificationCompleted: (credential) {
          onVerified(() => _prove(credential));
          if (!done.isCompleted) done.complete();
        },
        verificationFailed: (error) {
          if (!done.isCompleted) done.completeError(error);
        },
        codeSent: (verificationId, resendToken) {
          if (done.isCompleted) return;
          done.complete((verificationId: verificationId, resendToken: resendToken));
        },
        codeAutoRetrievalTimeout: (_) {},
      );
      unawaited(
        asked.catchError((Object error) {
          if (!done.isCompleted) done.completeError(error);
        }),
      );
      return await done.future.timeout(const Duration(seconds: 90));
    } catch (error) {
      throw OtpProblem(otpMessage(error, 'send'));
    }
  }

  /// Checks the code the customer typed.
  Future<String> confirm(SentCode sent, String code) =>
      _prove(PhoneAuthProvider.credential(verificationId: sent.verificationId, smsCode: code));

  Future<String> _prove(AuthCredential credential) async {
    try {
      final auth = FirebaseAuth.instance;
      final login = await auth.signInWithCredential(credential);
      final token = await login.user?.getIdToken();
      if (token == null) throw StateError('No ID token');
      unawaited(auth.signOut().catchError((Object _) {}));
      return token;
    } catch (error) {
      throw OtpProblem(otpMessage(error, 'check'));
    }
  }
}

/// What to tell the customer when sending or checking ([doing]) the code fails.
String otpMessage(Object error, String doing) =>
    switch (error is FirebaseAuthException ? error.code : '') {
      'invalid-phone-number' => 'Enter a valid 10-digit mobile number',
      'invalid-verification-code' => 'That code is wrong. Please check the SMS and try again.',
      'session-expired' || 'code-expired' => 'That code has expired. Please ask for a new one.',
      'too-many-requests' ||
      'quota-exceeded' => 'Too many tries. Please wait a few minutes and try again.',
      'network-request-failed' => "Can't connect. Check your internet and try again.",
      _ when doing == 'check' => "That code didn't work. Ask for a new one.",
      _ => "Couldn't send the code. Please try again.",
    };
