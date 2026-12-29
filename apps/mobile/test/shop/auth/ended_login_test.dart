import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/features/shop/account/addresses/address_form_page.dart';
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
    await openPage(tester, AddressFormPage(id: addressJson()['id'] as String));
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
  });
}
