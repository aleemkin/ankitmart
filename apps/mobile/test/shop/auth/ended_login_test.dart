import 'dart:async';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/state/shop.dart';
import 'package:ankitmart/features/shop/account/addresses/address_form_page.dart';
import 'package:ankitmart/features/shop/account/forget_customer.dart';
import 'package:ankitmart/features/shop/auth/login_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';

import '../../fakes/account.dart';
import '../../fakes/ended_login.dart';
import '../../helpers.dart';

const _why = "You've been logged out. Please log in again.";

void main() {
  testWidgets('a login that ends while an address is saved keeps what was typed', (tester) async {
    FakeGeolocator();
    final shop = await startEnded(const {'location': '{"pincode":"400001","area":"Fort"}'});
    serveAreas(shop);
    shop
      ..onGet('/me', (s) => s.reply(200, meJson))
      ..onGet(
        '/addresses',
        (s) => s.reply(200, {
          'items': [addressJson()],
        }),
      )
      ..onPatch(
        '/addresses/${addressJson()['id']}',
        (s) => s.reply(401, refusal('UNAUTHENTICATED', 'Please log in again')),
        data: Matchers.any,
      );
    final results = await openPage(tester, AddressFormPage(id: addressJson()['id'] as String));
    tester.view.physicalSize = const Size(400, 2400);
    await settle(tester);
    await tester.enterText(field('House'), '7 Mint Road');
    await tapText(tester, 'Save address');
    expect(shopApi.session.loggedIn.value, isFalse);
    expect(find.text(_why), findsOneWidget);
    await tester.tap(find.widgetWithText(SnackBarAction, 'Log in'));
    await settle(tester);
    expect(find.byType(LoginPage), findsOneWidget);
    Get.back<void>(); // as after logging in
    await settle(tester);
    expect(find.text('7 Mint Road'), findsOneWidget);
    await tester.pump(const Duration(seconds: 5));

    // The message is gone by now. Saving asks for the login again, and then goes on.
    expect(find.text(_why), findsNothing);
    await tapText(tester, 'Save address');
    expect(find.byType(LoginPage), findsOneWidget);
    shop.onPatch(
      '/addresses/${addressJson()['id']}',
      (s) => s.reply(200, addressJson()),
      data: Matchers.any,
    );
    await shopApi.session.signIn(accessToken: 'new', refreshToken: 'new');
    Get.back<bool>(result: true); // as the login page does
    await settle(tester);
    expect(find.text('Address updated'), findsOneWidget);
    expect(results, [addressJson()['id']]);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('somebody else who logs in over a typed address gets a new form', (tester) async {
    FakeGeolocator();
    final shop = await startEnded(const {
      'location': '{"pincode":"400001","area":"Fort"}',
      'customer': '"u1"',
    });
    serveAreas(shop);
    shop
      ..onGet('/me', (s) => s.reply(200, {...meJson, 'id': 'u1'}))
      ..onGet('/addresses', (s) => s.reply(200, {'items': <Object>[]}));
    await openPage(tester, const AddressFormPage());
    tester.view.physicalSize = const Size(400, 2400);
    await settle(tester);
    await tester.enterText(field('House'), '7 Mint Road');
    await shopApi.session.clear();
    await settle(tester);
    expect(find.text('7 Mint Road'), findsOneWidget);

    shop.onGet('/me', (s) => s.reply(200, {...meJson, 'id': 'u2', 'name': 'Bina Shah'}));
    rememberCustomer('u2'); // as the login page does
    await shopApi.session.signIn(accessToken: 'new', refreshToken: 'new');
    await settle(tester);
    expect(find.text('7 Mint Road'), findsNothing);
    expect(find.text('Bina Shah'), findsOneWidget);
  });

  testWidgets('a new customer who logs in over the form finds their name in it', (tester) async {
    FakeGeolocator();
    final shop = await startEnded(const {
      'location': '{"pincode":"400001","area":"Fort"}',
      'customer': '"u1"',
    });
    serveAreas(shop);
    shop
      ..onGet('/me', (s) => s.reply(200, {...meJson, 'id': 'u2', 'name': ''}))
      ..onGet('/addresses', (s) => s.reply(200, {'items': <Object>[]}));
    await openPage(tester, const AddressFormPage());
    tester.view.physicalSize = const Size(400, 2400);
    await settle(tester);
    expect(find.text('Bina Shah'), findsNothing);
    // The login page saves the name last.
    shop.onGet('/me', (s) => s.reply(200, {...meJson, 'id': 'u2', 'name': 'Bina Shah'}));
    unawaited(Shop.to.me.load());
    await settle(tester);
    expect(find.text('Bina Shah'), findsOneWidget);
  });

  testWidgets('an address opened with an ended login asks to log in, then loads', (tester) async {
    final shop = await startEnded(const {'location': '{"pincode":"400001","area":"Fort"}'});
    serveAreas(shop);
    shop.onGet(
      '/addresses',
      (s) => s.reply(401, refusal('UNAUTHENTICATED', 'Please log in again')),
    );
    await openPage(tester, AddressFormPage(id: addressJson()['id'] as String));
    expect(find.text('Try again'), findsNothing);
    expect(find.text('Log in to edit your address.'), findsOneWidget);
    await tester.tap(find.widgetWithText(FilledButton, 'Log in'));
    await settle(tester);
    expect(find.byType(LoginPage), findsOneWidget);
    shop
      ..onGet('/me', (s) => s.reply(200, meJson))
      ..onGet(
        '/addresses',
        (s) => s.reply(200, {
          'items': [addressJson()],
        }),
      );
    await shopApi.session.signIn(accessToken: 'new', refreshToken: 'new');
    Get.back<bool>(result: true);
    await settle(tester);
    expect(find.text('12 Church Street'), findsOneWidget);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('in admin mode nobody is told that the customer login ended', (tester) async {
    final shop = await startEnded(const {});
    await adminLogin();
    await pumpPage(tester, const Scaffold(body: Text('Deliveries')));
    shop.onGet('/me', (s) => s.reply(401, refusal('UNAUTHENTICATED', 'Please log in again')));
    unawaited(Shop.to.load());
    await settle(tester);
    expect(shopApi.session.loggedIn.value, isFalse);
    expect(find.text(_why), findsNothing);
    // The customer's login page still says it.
    expect(shopApi.session.endedByItself.value, isTrue);
  });
}
