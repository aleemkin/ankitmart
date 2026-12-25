import 'package:ankitmart_api/ankitmart_api.dart';

import '../device/push.dart';
import 'api.dart';

/// After the API accepts a phone login.
Future<void> signInCustomer(UserSession session) async {
  await shopApi.session.signIn(
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  );
  await Push.to.register();
}

/// Logs out on this phone, even if the API can't be told, such as when offline.
Future<void> logoutCustomer() => _logout(shopApi, shopApi.auth.authLogoutPost);

/// After the API accepts the admin's username and password.
Future<void> signInAdmin(AdminSession session) async {
  await adminApi.session.signIn(
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  );
  await Push.to.register();
}

/// Stop sharing the location first: see DeliveryTracker.
Future<void> logoutAdmin() => _logout(adminApi, adminApi.adminAuth.adminAuthLogoutPost);

Future<void> _logout(Api api, Function request) async {
  final body = SessionBody(
    client: ClientKind.app,
    refreshToken: api.session.refreshToken,
    fcmToken: Push.to.token,
  );
  try {
    await (Function.apply(request, const [], {#sessionBody: body}) as Future<Object?>).timeout(
      const Duration(seconds: 6),
    );
    if (body.fcmToken != null) Push.to.released(api);
  } catch (_) {}
  await api.session.clear();
}
