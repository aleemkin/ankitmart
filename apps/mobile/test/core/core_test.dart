import 'package:ankitmart/core/api.dart';
import 'package:ankitmart/core/cart.dart';
import 'package:ankitmart/core/format.dart';
import 'package:ankitmart/core/session.dart';
import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http_mock_adapter/http_mock_adapter.dart';

import '../helpers.dart';

CartItem item(String variant, {int qty = 1, int price = 1000}) => CartItem(
  productId: 'p',
  variantId: variant,
  slug: 's',
  name: 'Rice',
  variantLabel: '1 kg',
  price: price,
  mrp: price,
  image: null,
  qty: qty,
);

void main() {
  test('money and dates', () {
    expect(formatPaise(10000), '₹100');
    expect(formatPaise(12350), '₹123.50');
    expect(formatPaise(10000000), '₹1,00,000');
    expect(discountPercent(9000, 12000), 25);
    expect(discountPercent(12000, 12000), 0);
    // 20:00 UTC is already the next day in India.
    expect(formatDateTime(DateTime.utc(2026, 12, 19, 20)), '20 Dec, 1:30 am');
    expect(formatDay('2026-12-19'), 'Sat, 19 Dec');
  });

  test('cart: adds, limits, and keeps what was added while ordering', () async {
    await startTest();
    final cart = Cart.to
      ..add(item('a', qty: 2))
      ..add(item('a', qty: 49))
      ..add(item('b'));
    expect(cart.qtyOf('a'), Cart.maxQty);
    cart.removeOrdered([CartItemInput(productId: 'p', variantId: 'a', qty: 48)]);
    expect([cart.qtyOf('a'), cart.qtyOf('b')], [2, 1]);
    cart.setQty('b', 0);
    expect(cart.count, 2);
    expect(cart.total, 2000);
  });

  group('session', () {
    late DioAdapter api, refresh;
    late Api client;

    setUp(() async {
      await startTest(loggedIn: true);
      final refreshDio = Api.newDio();
      final dio = Api.newDio();
      refresh = DioAdapter(dio: refreshDio);
      api = DioAdapter(dio: dio);
      client = Api(Session.customer(dio: refreshDio), dio: dio);
      await client.session.restore();
      api
        ..onGet('/me', (s) => s.reply(401, _expired), headers: {'Authorization': 'Bearer token'})
        ..onGet('/me', (s) => s.reply(200, meJson), headers: {'Authorization': 'Bearer new'});
    });

    test('an expired access token is refreshed once and the request sent again', () async {
      refresh.onPost(
        '/auth/refresh',
        (s) => s.reply(200, {'accessToken': 'new', 'expiresAt': '2027-01-01T00:00:00.000Z'}),
        data: {'client': 'app', 'refreshToken': 'refresh'},
      );
      expect((await call(client.account.meGet)).name, 'Asha Rao');
      expect(client.session.refreshToken, 'refresh');
    });

    test('a login that is over logs out', () async {
      refresh.onPost('/auth/refresh', (s) => s.reply(401, _expired), data: Matchers.any);
      await expectLater(call(client.account.meGet), throwsA(isA<ApiProblem>()));
      expect(client.session.loggedIn.value, isFalse);
    });

    test('an API that is down keeps the login', () async {
      refresh.onPost('/auth/refresh', (s) => s.reply(503, 'down'), data: Matchers.any);
      await expectLater(
        call(client.account.meGet),
        throwsA(isA<ApiProblem>().having((p) => p.isOffline, 'offline', isTrue)),
      );
      expect(client.session.loggedIn.value, isTrue);
    });
  });
}

const _expired = {
  'error': {'code': 'UNAUTHORIZED', 'message': 'Please log in again'},
};
