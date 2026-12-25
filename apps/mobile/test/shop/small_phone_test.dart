import 'package:ankitmart/features/shop/account/account_page.dart';
import 'package:ankitmart/features/shop/account/addresses/address_form_page.dart';
import 'package:ankitmart/features/shop/account/addresses/addresses_page.dart';
import 'package:ankitmart/features/shop/account/delete_account_page.dart';
import 'package:ankitmart/features/shop/account/privacy_page.dart';
import 'package:ankitmart/features/shop/auth/login_page.dart';
import 'package:ankitmart/features/shop/location/location_sheet.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fakes/account.dart';
import '../helpers.dart';

/// Overflowing text fails a test by itself, so opening each page is the check.
void main() {
  final pages = <String, Widget>{
    'location': const LocationSheet(),
    'welcome': const LocationSheet(welcome: true),
    'account': const AccountPage(),
    'addresses': const AddressesPage(),
    'address form': const AddressFormPage(),
    'delete account': const DeleteAccountPage(),
    'privacy': const PrivacyPage(),
    'login': LoginPage(auth: FakePhoneAuth()),
  };
  for (final MapEntry(key: name, value: page) in pages.entries) {
    testWidgets('$name fits a small phone with large text', (tester) async {
      final fakes = await startTest(loggedIn: name != 'login');
      serveAreas(fakes.shop);
      fakes.shop
        ..onGet('/me/deletion', (s) => s.reply(200, {'allowed': true}))
        ..onGet(
          '/addresses',
          (s) => s.reply(200, {
            'items': [addressJson(label: 'My parents’ house in town', isDefault: false)],
          }),
        );
      tester.platformDispatcher.textScaleFactorTestValue = 1.3;
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
      await pumpPage(tester, page, size: const Size(360, 640));
      await settle(tester);
      if (name == 'login') {
        await tester.enterText(find.byType(TextField), '9876543210');
        await tapText(tester, 'Send code');
        expect(find.textContaining('Resend code in'), findsOneWidget);
      }
      for (var i = 0; i < 4; i++) {
        final scrollable = find.byType(Scrollable);
        if (scrollable.evaluate().isEmpty) break;
        await tester.drag(scrollable.first, const Offset(0, -500), warnIfMissed: false);
        await settle(tester);
      }
    });
  }
}
