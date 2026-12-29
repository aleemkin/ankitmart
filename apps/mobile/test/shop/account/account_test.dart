import 'dart:convert';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/env.dart';
import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/delivery_location.dart';
import 'package:ankitmart/core/state/shop.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/features/shop/account/account_page.dart';
import 'package:ankitmart/features/shop/account/delete_account_page.dart';
import 'package:ankitmart/features/shop/account/privacy_page.dart';
import 'package:ankitmart/features/shop/auth/login_page.dart';
import 'package:ankitmart/features/shop/catalog/search/search_page.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';

import '../../fakes/account.dart';
import '../../fakes/ended_login.dart';
import '../../helpers.dart';

const _cart = {
  'cart':
      '[{"productId":"p","variantId":"v","slug":"s","name":"Rice","variantLabel":"1 kg",'
      '"price":100,"mrp":100,"image":null,"qty":2}]',
};

/// What else the phone keeps for a customer.
final _kept = {
  ..._cart,
  'recent_searches': '["pregnancy test"]',
  'unanswered_order': jsonEncode({
    'key': 'k1',
    'userId': meJson['id'],
    'sentAt': DateTime.now().millisecondsSinceEpoch,
  }),
  'location': '{"pincode":"400001","area":"Fort","addressId":"a1"}',
};

void _expectForgotten() {
  final store = Get.find<Store>();
  for (final key in ['recent_searches', 'unanswered_order', 'customer']) {
    expect(store.read(key, (json) => json), isNull, reason: key);
  }
  expect(DeliveryLocation.to.addressId.value, isNull);
  expect(DeliveryLocation.to.pincode, '400001', reason: "the area isn't personal");
}

void main() {
  testWidgets('logged out: invites to log in and keeps the rest', (tester) async {
    await startTest();
    await pumpPage(tester, const AccountPage());
    await settle(tester);
    for (final text in ['Log in', 'Privacy policy', 'Call the shop']) {
      expect(find.text(text), findsOneWidget);
    }
    expect(find.text('Shop admin login'), findsOneWidget);
    expect(find.text('Log out'), findsNothing);
  });

  testWidgets('logging out asks first, works offline and keeps the cart', (tester) async {
    final fakes = await startTest(prefs: _cart, loggedIn: true);
    fakes.shop.onPost('/auth/logout', (s) => s.reply(503, 'down'), data: Matchers.any);
    await pumpPage(tester, const AccountPage());
    await settle(tester);
    expect(find.text('Asha Rao'), findsOneWidget);
    expect(find.text('+91 98765 43210'), findsOneWidget);
    await tapText(tester, 'Log out');
    expect(shopApi.session.loggedIn.value, isTrue);
    await tapText(tester, 'Log out');
    expect(shopApi.session.loggedIn.value, isFalse);
    expect(find.text("You're logged out"), findsOneWidget);
    expect(find.text('Log in'), findsOneWidget);
    expect(Cart.to.count, 2);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('logging out forgets the searches, the unanswered order and the address', (
    tester,
  ) async {
    final fakes = await startTest(prefs: _kept, loggedIn: true);
    fakes.shop.onPost('/auth/logout', (s) => s.reply(200, {'ok': true}), data: Matchers.any);
    await pumpPage(tester, const AccountPage());
    await settle(tester);
    await tapText(tester, 'Log out');
    await tapText(tester, 'Log out');
    _expectForgotten();
    expect(Cart.to.count, 2);
    // As the next person on this phone sees it.
    await openPage(tester, const SearchPage());
    expect(find.text('pregnancy test'), findsNothing);
  });

  testWidgets('a login that ends by itself is said, with a way back in, and nothing is forgotten', (
    tester,
  ) async {
    const why = "You've been logged out. Please log in again.";
    await startEnded(_kept);
    await pumpPage(tester, const AccountPage());
    await settle(tester);
    expect(shopApi.session.loggedIn.value, isFalse);
    expect(find.text(why), findsOneWidget);
    expect(Get.find<Store>().read('unanswered_order', (json) => json), isNotNull);
    await tester.tap(find.widgetWithText(SnackBarAction, 'Log in'));
    await settle(tester);
    expect(find.text('Log in with your phone'), findsWidgets);
    // The message may still be there: this one is on the page.
    expect(find.descendant(of: find.byType(LoginPage), matching: find.text(why)), findsWidgets);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('the details load again when the tab is opened, if they failed before', (
    tester,
  ) async {
    final fakes = await startTest(loggedIn: true);
    fakes.shop.onGet('/me', (s) => s.reply(503, 'down'));
    ShopShell.tab.value = ShopTab.home;
    await pumpPage(tester, const AccountPage());
    Shop.to.me.reset();
    Shop.to.me.load().ignore();
    await settle(tester);
    expect(find.text("Your details didn't load"), findsOneWidget);
    fakes.shop.onGet('/me', (s) => s.reply(200, meJson));
    ShopShell.tab.value = ShopTab.account;
    await settle(tester);
    expect(find.text('Asha Rao'), findsOneWidget);
    ShopShell.tab.value = ShopTab.home;
  });

  testWidgets('the name can be changed', (tester) async {
    final fakes = await startTest(loggedIn: true);
    fakes.shop.onPatch(
      '/me',
      (s) => s.reply(200, {...meJson, 'name': 'Asha R'}),
      data: jsonEncode({'name': 'Asha R'}),
    );
    await pumpPage(tester, const AccountPage(), size: const Size(400, 1100));
    await settle(tester);
    await tester.tap(find.byTooltip('Edit your name'));
    await tester.pump();
    await tester.enterText(find.byType(TextField), 'A');
    await tapText(tester, 'Save');
    expect(find.text('Enter at least 2 letters'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'Asha R');
    await tapText(tester, 'Save');
    expect(find.byType(TextField), findsNothing);
    expect(Shop.to.me.data.value?.name, 'Asha R');
  });

  group('deleting the account', () {
    /// All of the page on one screen: a list doesn't build what's far below.
    Future<void> openDelete(WidgetTester tester) async {
      await openPage(tester, const DeleteAccountPage());
      tester.view.physicalSize = const Size(400, 1200);
      await settle(tester);
    }

    testWidgets('is explained to someone who is logged out', (tester) async {
      await startTest();
      await pumpPage(tester, const DeleteAccountPage(), size: const Size(400, 1200));
      await settle(tester);
      expect(find.textContaining('are deleted straight away'), findsOneWidget);
      expect(find.text('Log in to delete your account'), findsOneWidget);
      expect(find.textContaining("the shop's own notes about the order stay"), findsOneWidget);
      expect(find.textContaining("We'll unblock it so that you can delete it."), findsOneWidget);
      expect(find.text('Call the shop'), findsOneWidget);
    });

    testWidgets("isn't offered while an order is in progress", (tester) async {
      final fakes = await startTest(loggedIn: true);
      fakes.shop.onGet(
        '/me/deletion',
        (s) => s.reply(200, {'allowed': false, 'reason': 'You have an order in progress.'}),
      );
      await pumpPage(tester, const DeleteAccountPage(), size: const Size(400, 1200));
      await settle(tester);
      expect(find.text('You have an order in progress.'), findsOneWidget);
      expect(find.text('Delete my account'), findsNothing);
    });

    testWidgets('without an answer, the next tap finds out that it was deleted', (tester) async {
      final shop = await startEnded(_kept);
      shop
        ..onGet('/me', (s) => s.reply(200, meJson))
        ..onGet('/me/deletion', (s) => s.reply(200, {'allowed': true}))
        ..onDelete('/me', (s) => s.reply(503, 'down'));
      await shopApi.session.signIn(accessToken: 'token', refreshToken: 'refresh');
      await openDelete(tester);
      await tapText(tester, 'Delete my account');
      await tapText(tester, 'Delete account');
      expect(find.textContaining("We couldn't confirm it."), findsOneWidget);
      expect(shopApi.session.loggedIn.value, isTrue);

      shop.onGet('/me/deletion', (s) => s.reply(401, refusal('UNAUTHENTICATED', 'Log in again')));
      await tapText(tester, 'Delete my account');
      expect(find.text('Your account was deleted'), findsOneWidget);
      expect(find.textContaining("You've been logged out"), findsNothing);
      expect(find.text('First page'), findsOneWidget);
      _expectForgotten();
      await tester.pump(const Duration(seconds: 5));
    });

    testWidgets('without an answer, and still there: asks and deletes it now', (tester) async {
      final fakes = await startTest(loggedIn: true);
      fakes.shop
        ..onGet('/me/deletion', (s) => s.reply(200, {'allowed': true}))
        ..onDelete('/me', (s) => s.reply(503, 'down'));
      await openDelete(tester);
      await tapText(tester, 'Delete my account');
      await tapText(tester, 'Delete account');
      fakes.shop.onDelete('/me', (s) => s.reply(200, {'ok': true}));
      await tapText(tester, 'Delete my account');
      expect(find.text('Delete your account for good?'), findsOneWidget);
      await tapText(tester, 'Delete account');
      expect(find.text('Your account was deleted'), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
    });

    testWidgets('asks first, then ends the login and forgets everything', (tester) async {
      final fakes = await startTest(prefs: _kept, loggedIn: true);
      fakes.shop
        ..onGet('/me/deletion', (s) => s.reply(200, {'allowed': true}))
        ..onDelete('/me', (s) => s.reply(200, {'ok': true}));
      await openDelete(tester);
      await tapText(tester, 'Delete my account');
      await tapText(tester, 'Keep my account');
      expect(shopApi.session.loggedIn.value, isTrue);
      await tapText(tester, 'Delete my account');
      await tapText(tester, 'Delete account');
      expect(shopApi.session.loggedIn.value, isFalse);
      expect(find.text('First page'), findsOneWidget);
      expect(find.text('Your account was deleted'), findsOneWidget);
      _expectForgotten();
      expect(Cart.to.items, isEmpty);
      await tester.pump(const Duration(seconds: 5));
    });
  });

  testWidgets('the privacy policy has the shop number', (tester) async {
    await startTest();
    await pumpPage(tester, const PrivacyPage(), size: const Size(400, 4000));
    await settle(tester);
    expect(find.text('Deleting your account'), findsOneWidget);
    for (final text in [
      "the shop's own notes about the order stay with it.",
      'that a person, not a bot, is asking for the code.',
      'If your account is blocked, contact the shop first.',
      '${Uri.parse(Env.website).host}/account/delete',
    ]) {
      expect(find.textContaining(text), findsOneWidget, reason: text);
    }
    expect(find.text('Call the shop'), findsOneWidget);
  });
}
