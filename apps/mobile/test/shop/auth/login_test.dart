import 'dart:async';
import 'dart:convert';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/state/shop.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/core/text/format.dart';
import 'package:ankitmart/features/shop/account/rules.dart';
import 'package:ankitmart/features/shop/auth/login_page.dart';
import 'package:ankitmart/features/shop/auth/phone_auth.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';

import '../../fakes/account.dart';
import '../../helpers.dart';

Map<String, Object> _session({bool needsName = false}) => {
  'accessToken': 'new',
  'refreshToken': 'refresh',
  'expiresAt': '2030-01-01T00:00:00.000Z',
  'user': {...meJson, if (needsName) 'name': ''},
  'needsName': needsName,
};

void _answer(DioAdapter shop, int status, Object body, {String proof = 'proof'}) => shop.onPost(
  '/auth/firebase',
  (s) => s.reply(status, body),
  data: jsonEncode({'idToken': proof, 'client': 'app'}),
);

/// Firebase takes its time to send the code.
class _SlowPhoneAuth extends FakePhoneAuth {
  final sent = Completer<SentCode?>();

  @override
  Future<SentCode?> sendCode(
    String phone, {
    int? resendToken,
    required void Function(PhoneProof proof) onVerified,
  }) => sent.future;
}

/// Remembers the resend tokens it got. The first [failing] tries with one fail.
class _TokenPhoneAuth extends FakePhoneAuth {
  _TokenPhoneAuth({this.failing = 0});
  int failing;
  final tokens = <int?>[];

  @override
  Future<SentCode?> sendCode(
    String phone, {
    int? resendToken,
    required void Function(PhoneProof proof) onVerified,
  }) {
    tokens.add(resendToken);
    if (resendToken != null && failing-- > 0) throw const OtpProblem('No.');
    return super.sendCode(phone, resendToken: resendToken, onVerified: onVerified);
  }
}

Future<List<Object?>> _toCode(WidgetTester tester, FakePhoneAuth auth) async {
  final results = await openPage(tester, LoginPage(auth: auth));
  await tester.enterText(find.byType(TextField), '+91 98765 43210');
  await tapText(tester, 'Send code');
  return results;
}

Future<void> _type(WidgetTester tester, String code) async {
  await tester.enterText(find.byType(TextField), code);
  await settle(tester);
}

void main() {
  test('numbers are cleaned of what autofill and pasting bring along', () {
    for (final text in ['+91 98765 43210', '919876543210', '09876543210', '98765-43210']) {
      expect(mobileDigits(text), '9876543210');
    }
    expect(mobileDigits('9198765432'), '9198765432');
    expect(Rules.isMobile('5876543210'), isFalse);
  });

  test("an unknown problem with checking isn't called a problem with sending", () {
    expect(otpMessage(StateError('?'), 'check'), "That code didn't work. Ask for a new one.");
    expect(otpMessage(StateError('?'), 'send'), "Couldn't send the code. Please try again.");
    expect(
      otpMessage(FirebaseAuthException(code: 'session-expired'), 'check'),
      'That code has expired. Please ask for a new one.',
    );
  });

  testWidgets('the right code logs in and closes with true', (tester) async {
    final fakes = await startTest();
    _answer(fakes.shop, 200, _session());
    final auth = FakePhoneAuth();
    final results = await _toCode(tester, auth);
    expect(auth.phones, ['+919876543210']);
    expect(find.text('Enter the code we sent to +91 98765 43210.'), findsOneWidget);
    expect(find.textContaining('Resend code in'), findsOneWidget);
    await _type(tester, '123456');
    expect(results, [true]);
    expect(shopApi.session.accessToken, 'new');
    expect(Shop.to.me.data.value?.name, 'Asha Rao');
  });

  testWidgets('a wrong number sends nothing', (tester) async {
    await startTest();
    final auth = FakePhoneAuth();
    await openPage(tester, LoginPage(auth: auth));
    await tester.enterText(find.byType(TextField), '12345');
    await tapText(tester, 'Send code');
    expect(find.text('Enter a valid 10-digit mobile number'), findsOneWidget);
    expect(auth.phones, isEmpty);
  });

  testWidgets("the number can't be changed while its code is being sent", (tester) async {
    await startTest();
    final auth = _SlowPhoneAuth();
    bool readOnly() => tester.widget<TextField>(find.byType(TextField)).readOnly;
    await openPage(tester, LoginPage(auth: auth));
    expect(readOnly(), isFalse);
    await tester.enterText(find.byType(TextField), '9876543210');
    await tapText(tester, 'Send code');
    expect(find.text('Sending code…'), findsOneWidget);
    expect(readOnly(), isTrue);
    auth.sent.completeError(const OtpProblem('No signal.'));
    await settle(tester);
    expect(readOnly(), isFalse);
  });

  testWidgets('changing the number clears the error about the old code', (tester) async {
    await startTest();
    await _toCode(tester, FakePhoneAuth());
    await _type(tester, '000000');
    expect(find.textContaining('That code is wrong'), findsOneWidget);
    await tapText(tester, 'Change number');
    expect(find.textContaining('That code is wrong'), findsNothing);
    expect(find.text('Send code'), findsOneWidget);
  });

  testWidgets('a new code can be asked for after 30 seconds', (tester) async {
    await startTest();
    final auth = FakePhoneAuth();
    await _toCode(tester, auth);
    for (var i = 0; i < 31; i++) {
      await tester.pump(const Duration(seconds: 1));
    }
    await tapText(tester, 'Resend code');
    expect(auth.phones, hasLength(2));
  });

  testWidgets('logging in again within a minute asks for a new SMS', (tester) async {
    await startTest();
    // A number of its own: the last code is remembered beyond one page, and beyond one test.
    Future<void> ask(_TokenPhoneAuth auth, String number) async {
      await openPage(tester, LoginPage(auth: auth));
      await tester.enterText(find.byType(TextField), number);
      await tapText(tester, 'Send code');
      expect(find.text('Enter the code we sent to ${formatPhone('+91$number')}.'), findsOneWidget);
      Get.back<void>();
      await settle(tester);
    }

    final first = _TokenPhoneAuth();
    await ask(first, '9000000011');
    expect(first.tokens, [null]);
    final again = _TokenPhoneAuth(failing: 1);
    await ask(again, '9000000011');
    expect(again.tokens, [1, null], reason: 'once more without the token, if that fails');
    final other = _TokenPhoneAuth();
    await ask(other, '9000000012');
    expect(other.tokens, [null], reason: 'the token belongs to the other number');
  });

  testWidgets('after a login that ended by itself, the page says why it asks', (tester) async {
    const why = "You've been logged out. Please log in again.";
    final fakes = await startTest(loggedIn: true);
    _answer(fakes.shop, 200, _session());
    await openPage(tester, LoginPage(auth: FakePhoneAuth()));
    expect(find.text(why), findsNothing);
    Get.back<void>();
    await settle(tester);
    shopApi.session.endedByItself.value = true;
    await _toCode(tester, FakePhoneAuth());
    await tapText(tester, 'Change number');
    expect(find.text(why), findsOneWidget);
    await tapText(tester, 'Send code');
    await _type(tester, '123456');
    expect(shopApi.session.endedByItself.value, isFalse);
  });

  testWidgets("somebody else's login forgets what was kept for the last customer", (tester) async {
    final kept = {'recent_searches': '["whisper pads"]'};
    String? searches() => Get.find<Store>().read('recent_searches', (json) => '$json');

    // The same customer again, after the login ended by itself.
    final fakes = await startTest(prefs: {...kept, 'customer': '"${meJson['id']}"'});
    _answer(fakes.shop, 200, _session());
    await _toCode(tester, FakePhoneAuth());
    await _type(tester, '123456');
    expect(searches(), contains('whisper pads'));

    await Get.find<Store>().write('customer', 'somebody else');
    await shopApi.session.clear();
    await _toCode(tester, FakePhoneAuth());
    await _type(tester, '123456');
    expect(searches(), isNull);
  });

  testWidgets('a blocked customer gets the shop number', (tester) async {
    final fakes = await startTest();
    _answer(fakes.shop, 403, refusal('ACCOUNT_BLOCKED', 'Your account is blocked. Call the shop.'));
    await _toCode(tester, FakePhoneAuth());
    await _type(tester, '123456');
    expect(find.text('Your account is blocked. Call the shop.'), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);
  });

  testWidgets('after a server error, Log in works again with the same code', (tester) async {
    final fakes = await startTest();
    _answer(fakes.shop, 500, refusal('INTERNAL', 'Something went wrong'));
    final auth = FakePhoneAuth();
    final results = await _toCode(tester, auth);
    await _type(tester, '123456');
    expect(find.text('Something went wrong'), findsOneWidget);
    _answer(fakes.shop, 200, _session());
    await tapText(tester, 'Log in');
    expect(results, [true]);
    expect(auth.confirmed, ['123456']); // the code works only once
  });

  testWidgets('Android can prove the number by itself, at once or later', (tester) async {
    final fakes = await startTest();
    _answer(fakes.shop, 200, _session(), proof: 'automatic');
    expect(await _toCode(tester, FakePhoneAuth(instant: true)), [true]);

    await shopApi.session.clear();
    final auth = FakePhoneAuth();
    final results = await _toCode(tester, auth);
    auth.verified(() async => 'automatic');
    await settle(tester);
    expect(results, [true]);
  });

  testWidgets('a new customer gives their name', (tester) async {
    final fakes = await startTest();
    _answer(fakes.shop, 200, _session(needsName: true));
    fakes.shop.onPatch('/me', (s) => s.reply(200, meJson), data: jsonEncode({'name': 'Asha Rao'}));
    final results = await _toCode(tester, FakePhoneAuth());
    await _type(tester, '123456');
    expect(find.text("What's your name?"), findsOneWidget);
    await tester.enterText(find.byType(TextField), ' A ');
    await tapText(tester, 'Continue');
    expect(find.text('Enter at least 2 letters'), findsOneWidget);
    await tester.enterText(find.byType(TextField), ' Asha Rao ');
    await tapText(tester, 'Continue');
    expect(results, [true]);
    expect(Shop.to.me.data.value?.name, 'Asha Rao');
  });

  testWidgets('leaving at the name still counts as logged in', (tester) async {
    final fakes = await startTest();
    _answer(fakes.shop, 200, _session(needsName: true));
    final results = await _toCode(tester, FakePhoneAuth());
    await _type(tester, '123456');
    await tester.binding.handlePopRoute();
    await settle(tester);
    expect(results, [true]);
  });

  testWidgets('without Firebase the page says so and sends nothing', (tester) async {
    await startTest();
    final auth = FakePhoneAuth(ready: false);
    await openPage(tester, LoginPage(auth: auth));
    expect(find.textContaining("Phone login isn't working right now"), findsOneWidget);
    await tester.enterText(find.byType(TextField), '9876543210');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await settle(tester);
    expect(auth.phones, isEmpty);
  });
}
