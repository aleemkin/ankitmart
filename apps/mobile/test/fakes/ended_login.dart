import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/api/session.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/main.dart';
import 'package:get/get.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../helpers.dart';
import 'account.dart';

/// Logged in, but the API has ended the login: what needs one is refused, also after a refresh.
Future<DioAdapter> startEnded(Map<String, Object> prefs) async {
  await startTest(prefs: prefs, loggedIn: true);
  await Get.deleteAll(force: true);
  final dio = Api.newDio(), refreshDio = Api.newDio();
  final ended = refusal('UNAUTHENTICATED', 'Please log in again');
  final shop = DioAdapter(dio: dio)
    ..onGet('/settings/public', (s) => s.reply(200, settingsJson))
    ..onGet('/me', (s) => s.reply(401, ended));
  DioAdapter(dio: refreshDio)
      .onPost('/auth/refresh', (s) => s.reply(401, ended), data: Matchers.any);
  await startServices(
    Store(await SharedPreferences.getInstance()),
    shop: Api(Session.customer(dio: refreshDio), dio: dio),
  );
  return shop;
}
