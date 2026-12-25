import 'dart:convert';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/state/cart.dart';
import 'package:ankitmart/core/state/shop.dart';
import 'package:ankitmart/features/shop/account/account_page.dart';
import 'package:ankitmart/features/shop/account/delete_account_page.dart';
import 'package:ankitmart/features/shop/account/privacy_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';

import '../../fakes/account.dart';
import '../../helpers.dart';

const _cart = {
  'cart':
      '[{"productId":"p","variantId":"v","slug":"s","name":"Rice","variantLabel":"1 kg",'
      '"price":100,"mrp":100,"image":null,"qty":2}]',
};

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
    testWidgets('is explained to someone who is logged out', (tester) async {
      await startTest();
      await pumpPage(tester, const DeleteAccountPage());
      await settle(tester);
      expect(find.textContaining('are deleted straight away'), findsOneWidget);
      expect(find.text('Log in to delete your account'), findsOneWidget);
    });

    testWidgets("isn't offered while an order is in progress", (tester) async {
      final fakes = await startTest(loggedIn: true);
      fakes.shop.onGet(
        '/me/deletion',
        (s) => s.reply(200, {'allowed': false, 'reason': 'You have an order in progress.'}),
      );
      await pumpPage(tester, const DeleteAccountPage());
      await settle(tester);
      expect(find.text('You have an order in progress.'), findsOneWidget);
      expect(find.text('Delete my account'), findsNothing);
    });

    testWidgets('asks first, then ends the login', (tester) async {
      final fakes = await startTest(loggedIn: true);
      fakes.shop
        ..onGet('/me/deletion', (s) => s.reply(200, {'allowed': true}))
        ..onDelete('/me', (s) => s.reply(200, {'ok': true}));
      await openPage(tester, const DeleteAccountPage());
      await tapText(tester, 'Delete my account');
      await tapText(tester, 'Keep my account');
      expect(shopApi.session.loggedIn.value, isTrue);
      await tapText(tester, 'Delete my account');
      await tapText(tester, 'Delete account');
      expect(shopApi.session.loggedIn.value, isFalse);
      expect(find.text('First page'), findsOneWidget);
      expect(find.text('Your account was deleted'), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
    });
  });

  testWidgets('the privacy policy has the shop number', (tester) async {
    await startTest();
    await pumpPage(tester, const PrivacyPage(), size: const Size(400, 4000));
    await settle(tester);
    expect(find.text('Deleting your account'), findsOneWidget);
    expect(find.text('Call the shop'), findsOneWidget);
  });
}
