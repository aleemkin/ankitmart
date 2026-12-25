import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/api/session.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/core/theme/app_theme.dart';
import 'package:ankitmart/core/theme/look_controller.dart';
import 'package:ankitmart/core/widgets/feedback.dart';
import 'package:ankitmart/main.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Fakes for one test: the API's answers for the shop and for admin mode.
typedef Fakes = ({DioAdapter shop, DioAdapter admin});

/// Starts the app's services with fake storage and a fake API. [prefs] are JSON strings, such as
/// `{'location': '{"pincode":"400001","area":"Fort"}'}`.
Future<Fakes> startTest({Map<String, Object> prefs = const {}, bool loggedIn = false}) async {
  TestWidgetsFlutterBinding.ensureInitialized();
  Get.testMode = true;
  addTearDown(Get.reset);
  FlutterSecureStorage.setMockInitialValues({
    if (loggedIn) 'customer_session': '{"access":"token","refresh":"refresh"}',
  });
  SharedPreferences.setMockInitialValues({
    // Whatever the date, tests never run in a festival theme by surprise.
    'app_theme': '"classic"',
    ...prefs,
  });

  final shopDio = Api.newDio();
  final adminDio = Api.newDio();
  final shop = DioAdapter(dio: shopDio);
  final admin = DioAdapter(dio: adminDio);
  shop.onGet('/settings/public', (server) => server.reply(200, settingsJson));
  if (loggedIn) shop.onGet('/me', (server) => server.reply(200, meJson));
  await startServices(
    Store(await SharedPreferences.getInstance()),
    shop: Api(Session.customer(dio: Dio()), dio: shopDio),
    admin: Api(Session.admin(dio: Dio()), dio: adminDio),
  );
  return (shop: shop, admin: admin);
}

/// Turns admin mode on.
Future<void> adminLogin() => adminApi.session.signIn(accessToken: 'token', refreshToken: 'refresh');

/// Shows one page with the app's theme.
Future<void> pumpPage(WidgetTester tester, Widget page, {Size size = const Size(400, 850)}) async {
  tester.view
    ..physicalSize = size
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
    GetMaterialApp(
      scaffoldMessengerKey: messengerKey,
      theme: buildTheme(LookController.to.look.value.colors),
      home: page,
    ),
  );
}

const settingsJson = {
  'shopName': 'AnkitMart',
  'shopPhone': '+919876543210',
  'upiVpa': 'shop@okaxis',
  'codEnabled': true,
  'upiEnabled': true,
  'expressEnabled': true,
  'minOrderValue': 10000,
  'deliveryFee': 2000,
  'expressFee': 3000,
  'storeOpen': true,
  // One the app doesn't know, so it changes nothing: tests choose their own look.
  'appTheme': 'from the future',
};

const meJson = {
  'id': 'aaaaaaaaaaaaaaaaaaaaaaaa',
  'phone': '+919876543210',
  'name': 'Asha Rao',
  'createdAt': '2026-12-19T10:00:00.000Z',
};

/// One product as the API sends it.
Map<String, dynamic> productJson({
  String id = 'b00000000000000000000001',
  String name = 'Basmati Rice',
  int price = 9000,
  int mrp = 12000,
  int stock = 10,
  List<Map<String, dynamic>>? variants,
}) => {
  'id': id,
  'name': name,
  'slug': name.toLowerCase().replaceAll(' ', '-'),
  'description': 'Long grain rice.',
  'categoryId': 'c00000000000000000000001',
  'images': <Object>[],
  'variants': variants ?? [variantJson(price: price, mrp: mrp, stock: stock)],
};

Map<String, dynamic> variantJson({
  String id = 'a00000000000000000000001',
  String label = '500 g',
  int price = 9000,
  int mrp = 12000,
  int stock = 10,
}) => {'id': id, 'label': label, 'price': price, 'mrp': mrp, 'stock': stock, 'isActive': true};
