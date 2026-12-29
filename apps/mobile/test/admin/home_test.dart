import 'dart:async';

import 'package:ankitmart/app.dart';
import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/api/resource.dart';
import 'package:ankitmart/core/text/format.dart';
import 'package:ankitmart/core/widgets/states.dart';
import 'package:ankitmart/features/admin/admin_home.dart';
import 'package:ankitmart/features/admin/deliveries/deliveries_list.dart';
import 'package:ankitmart/features/admin/deliveries/delivery_card.dart';
import 'package:ankitmart/features/admin/deliveries/order_text.dart';
import 'package:ankitmart/features/admin/login/admin_login_page.dart';
import 'package:ankitmart/features/admin/order/admin_order_page.dart';
import 'package:ankitmart/features/admin/tracking/delivery_tracker.dart';
import 'package:ankitmart/features/admin/tracking/location_source.dart';
import 'package:ankitmart/features/shop/layout/shop_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

import '../fakes/admin.dart';
import '../fakes/web_view.dart';
import 'shop.dart';

const _stale = "Couldn't refresh. This may be out of date.";

void main() {
  late AdminShop shop;

  setUp(() async => shop = await AdminShop.start());

  Future<void> openTab(WidgetTester tester, AdminTab tab) async {
    await tester.tap(find.byKey(ValueKey(tab)));
    await wait(tester);
  }

  /// The next turn of the pages that load again by themselves.
  Future<void> nextRefresh(WidgetTester tester) async {
    await tester.pump(const Duration(seconds: 31));
    await wait(tester);
  }

  group('what else waits for the admin', () {
    Map<String, dynamic> refund(String id) => orderJson(
      id: id,
      status: 'cancelled',
      payment: upi('submitted', utr: '123456789012', refund: 'pending'),
    );

    testWidgets('one refund shows although all is delivered, and opens here', (tester) async {
      shop.orders = {'o1': refund('o1')};
      await shop.open(tester, const AdminHome());
      expect(find.text('All done for today'), findsOneWidget);
      await tester.tap(find.text('1 refund to send'));
      await wait(tester);
      expect(find.byType(AdminOrderPage), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('Mark refund sent'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
    });

    testWidgets('several refunds and the orders of tomorrow open on the website', (tester) async {
      final web = FakeWebView();
      shop
        ..orders = {'o1': refund('o1'), 'o2': refund('o2'), 'o3': orderJson(id: 'o3')}
        ..tomorrow = 1;
      await shop.open(tester, const AdminHome());
      await tester.tap(find.text('2 refunds to send'));
      await wait(tester);
      expect(web.loaded.last, 'https://ankitmart.in/admin/refunds');
      await tester.tap(find.byTooltip('Close the website'));
      await wait(tester);
      await tester.tap(find.text('1 order for tomorrow'));
      await wait(tester);
      final tomorrow = DateTime.now().toUtc().add(const Duration(days: 1, hours: 5, minutes: 30));
      expect(
        web.loaded.last,
        'https://ankitmart.in/admin/orders?date=${tomorrow.toIso8601String().substring(0, 10)}',
      );
    });

    testWidgets('counts only the UPI payments still to check', (tester) async {
      shop.orders = {
        'o1': orderJson(
          status: 'delivered',
          payment: upi('submitted', utr: '123456789012'),
        ),
        'o2': orderJson(
          id: 'o2',
          status: 'delivered',
          payment: upi('rejected', utr: '2'),
        ),
      };
      await shop.open(tester, const AdminHome());
      await tester.tap(find.text('1 UPI payment to check'));
      await wait(tester);
      expect(find.text('123456789012'), findsOneWidget);
      await tester.tap(find.text('Money received'));
      await wait(tester);
      await tester.tap(find.text('Yes, money received'));
      await wait(tester);
      await tester.pageBack();
      await wait(tester);
      expect(find.text('All done for today'), findsOneWidget);
      expect(find.textContaining('to check'), findsNothing);
    });

    testWidgets('nothing extra shows when there is nothing', (tester) async {
      await shop.open(tester, const AdminHome());
      expect(find.byType(DeliveryCard), findsOneWidget);
      for (final words in ['refund', 'to check', 'tomorrow', 'Notifications are off', _stale]) {
        expect(find.textContaining(words), findsNothing);
      }
    });

    testWidgets('refunds that cannot be loaded are not passed over in silence', (tester) async {
      shop
        ..orders = {}
        ..answer('/admin/refunds', (_) => refusal(500, 'INTERNAL'));
      await shop.open(tester, const AdminHome());
      expect(find.text(_stale), findsOneWidget);
    });
  });

  group('Done', () {
    testWidgets('asks for what was delivered today, whatever day it was due', (tester) async {
      shop.orders = {
        'o1': orderJson(
          status: 'delivered',
          date: '2026-12-18',
          payment: {'method': 'cod', 'status': 'collected', 'collectedVia': 'cash'},
        ),
      };
      await shop.open(tester, const AdminHome());
      final asked = shop.server.requests.lastWhere((r) => r.path == '/admin/orders').query;
      expect(asked['deliveredOn'], matches(r'^\d{4}-\d\d-\d\d$'));
      expect(asked['date'], isNull);
      await openTab(tester, AdminTab.done);
      expect(find.text('Cash collected'), findsOneWidget);
      expect(find.text('AM-7K3F9Q'), findsOneWidget);
    });

    testWidgets('never says "nothing" before it knows', (tester) async {
      final slow = Completer<Answer>();
      final usual = shop.api;
      shop.server.answer = (request) =>
          request.path == '/admin/orders' ? slow.future : usual(request);
      await shop.open(tester, const AdminHome());
      expect(find.text('–'), findsOneWidget);
      await openTab(tester, AdminTab.done);
      expect(find.byType(Skeleton), findsWidgets);
      expect(find.textContaining('Nothing delivered'), findsNothing);
      slow.complete(refusal(500, 'INTERNAL', 'Something went wrong.'));
      await wait(tester);
      expect(find.text("This didn't load"), findsOneWidget);
      shop.server.answer = usual;
      await tester.tap(find.text('Try again'));
      await wait(tester);
      expect(find.text('Nothing delivered yet today'), findsOneWidget);
    });

    testWidgets('keeps the old rows when a refresh fails, and says so', (tester) async {
      shop.orders = {'o1': orderJson(status: 'delivered')};
      await shop.open(tester, const AdminHome());
      await openTab(tester, AdminTab.done);
      shop.server.answer = offline;
      await nextRefresh(tester);
      expect(find.byType(DeliveryCard), findsOneWidget);
      expect(find.text(_stale), findsOneWidget);
      shop.server.answer = shop.api;
      await nextRefresh(tester);
      expect(find.text(_stale), findsNothing);
    });
  });

  testWidgets('shows the new day together with its list', (tester) async {
    await shop.open(tester, const AdminHome());
    final controller = tester.widget<DeliveriesList>(find.byType(DeliveriesList)).controller;
    controller.day.value = '2020-01-31'; // the app was left open that day
    await wait(tester);
    expect(find.text(formatDay('2020-01-31')), findsOneWidget);
    AppResume.to.count.value++;
    await wait(tester);
    expect(find.text(formatDay('2020-01-31')), findsNothing);
    expect(find.text(formatDay(indiaToday())), findsOneWidget);
  });

  testWidgets('asks before taking over from another phone, and says what happens', (tester) async {
    shop.orders = {'o1': orderJson(status: 'out_for_delivery')};
    await shop.open(tester, const AdminHome());
    shop.answer('/admin/location', (_) => refusal(409, 'SHARING_ELSEWHERE'));
    await tester.tap(find.text('Start delivery'));
    await wait(tester);
    shop.location.moveTo(19, 72.8);
    await wait(tester);
    expect(find.text('Another phone is already sharing'), findsOneWidget);
    expect(
      find.text(
        'Use this phone instead? The other one stops sharing, and customers see where this phone is.',
      ),
      findsOneWidget,
    );
    await tester.tap(find.text('Go back'));
    await wait(tester);
    expect(DeliveryTracker.to.state.value, Sharing.off);
    expect(shop.server.sent('POST', '/admin/location'), hasLength(1));
  });

  testWidgets('says that notifications are off, until they are on again', (tester) async {
    notificationsOn = false;
    await shop.open(tester, const AdminHome());
    expect(find.textContaining('Notifications are off'), findsOneWidget);
    await tester.tap(find.text('Open settings'));
    expect(shop.location.opened, 1);
    notificationsOn = true;
    AppResume.to.count.value++;
    await wait(tester);
    expect(find.textContaining('Notifications are off'), findsNothing);
  });

  group('the location', () {
    testWidgets('says what to change instead of jumping to the settings', (tester) async {
      shop.location.allowed = LocationAccess.off;
      await shop.open(tester, const AdminHome());
      await tester.tap(find.text('Nearest first'));
      await wait(tester);
      expect(find.text("Your phone's location is off."), findsOneWidget);
      expect(shop.location.opened, 0);
      await tester.tap(find.text('Turn on'));
      expect(shop.location.opened, 1);
      for (final (access, words) in [
        (LocationAccess.deniedForever, "AnkitMart isn't allowed to use your location."),
        (LocationAccess.denied, 'Allow your location to sort by distance'),
      ]) {
        shop.location.allowed = access;
        await tester.tap(find.text('Nearest first'));
        await wait(tester);
        expect(find.textContaining(words), findsOneWidget);
      }
    });

    testWidgets('a tap while the orders change places does nothing', (tester) async {
      final far = orderJson(id: 'far')..['orderNo'] = 'AM-FAR';
      final near = orderJson(id: 'near')..['orderNo'] = 'AM-NEAR';
      (far['address'] as Map)['location'] = {'lat': 19.2, 'lng': 72.8};
      (near['address'] as Map)['location'] = {'lat': 19.0, 'lng': 72.8};
      shop.orders = {'far': far, 'near': near};
      final found = Completer<LatLng?>();
      shop.location.finding = found.future;
      await shop.open(tester, const AdminHome());
      found.complete(const LatLng(19, 72.8));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));
      expect(
        tester.getTopLeft(find.text('AM-NEAR')).dy,
        lessThan(tester.getTopLeft(find.text('AM-FAR')).dy),
      );
      await tester.tapAt(tester.getCenter(find.text('Confirm order').first));
      await wait(tester);
      expect(shop.orders.values.map((order) => order['status']), everyElement('placed'));
      await tester.pump(const Duration(seconds: 1));
      await tester.tapAt(tester.getCenter(find.text('Confirm order').first));
      await wait(tester);
      expect(shop.orders['near']!['status'], 'confirmed');
      expect(shop.orders['far']!['status'], 'placed');
    });

    testWidgets('forgets the distances once the location is gone', (tester) async {
      shop.location.at = const LatLng(19, 72.8);
      await shop.open(tester, const AdminHome());
      expect(find.textContaining('m away'), findsOneWidget);
      shop.location.allowed = LocationAccess.off;
      await nextRefresh(tester);
      expect(find.textContaining('m away'), findsNothing);
      expect(find.text('Express first, then by time'), findsOneWidget);
    });

    testWidgets('the map says when nothing is left to deliver', (tester) async {
      shop.orders = {};
      await shop.open(tester, const AdminHome());
      await openTab(tester, AdminTab.map);
      expect(find.text('Nothing left to deliver today'), findsOneWidget);
    });
  });

  testWidgets('Back opens Deliveries first, also while sharing', (tester) async {
    shop.orders = {'o1': orderJson(status: 'out_for_delivery')};
    await shop.open(tester, const AdminHome());
    await openTab(tester, AdminTab.done);
    await tester.binding.handlePopRoute();
    await wait(tester);
    expect(find.text("Today's deliveries"), findsOneWidget);

    await tester.tap(find.text('Start delivery'));
    await wait(tester);
    shop.location.moveTo(19, 72.8);
    await wait(tester);
    await openTab(tester, AdminTab.done);
    await tester.binding.handlePopRoute();
    await wait(tester);
    expect(find.text("Today's deliveries"), findsOneWidget);
    expect(DeliveryTracker.to.isActive, isTrue);
    unawaited(DeliveryTracker.to.stop());
    await wait(tester);
  });

  testWidgets('an order marked out reminds the admin to share again', (tester) async {
    shop.orders = {'o1': orderJson(status: 'packed')};
    await shop.open(tester, const AdminHome());
    DeliveryTracker.to.note.value = (text: 'No order is out any more.', fix: null);
    await tester.tap(find.text('Out for delivery'));
    await wait(tester);
    expect(find.text('No order is out any more.'), findsNothing);
    expect(
      find.text("AM-7K3F9Q: out for delivery. The customer can't see where you are yet."),
      findsOneWidget,
    );
    await tester.tap(find.widgetWithText(SnackBarAction, 'Start delivery'));
    await wait(tester);
    expect(DeliveryTracker.to.isActive, isTrue);
    unawaited(DeliveryTracker.to.stop());
    await wait(tester);
  });

  group('when admin mode ends', () {
    Future<void> openApp(WidgetTester tester) async {
      shop.orders = {'o1': orderJson(status: 'out_for_delivery')};
      tester.view
        ..physicalSize = const Size(400, 850)
        ..devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(AnkitMartApp(ready: Future.value()));
      for (var i = 0; i < 4; i++) {
        await wait(tester);
      }
      expect(find.byType(AdminHome), findsOneWidget);
      await tester.tap(find.text('Start delivery'));
      await wait(tester);
      shop.location.moveTo(19, 72.8);
      await wait(tester);
      expect(find.text('Sharing your location'), findsOneWidget);
    }

    Future<void> closeApp(WidgetTester tester) async {
      await tester.pumpWidget(const SizedBox());
      await tester.pump(const Duration(seconds: 10));
    }

    testWidgets('by itself, the login opens and says what happened', (tester) async {
      await openApp(tester);
      await adminApi.session.clear();
      await wait(tester);
      expect(find.byType(AdminLoginPage), findsOneWidget);
      expect(
        find.text(
          "Your login has ended. Please log in again. Customers can't see where you are any more.",
        ),
        findsOneWidget,
      );
      await tester.pageBack();
      await wait(tester);
      expect(find.byType(ShopShell), findsOneWidget);
      await closeApp(tester);
    });

    testWidgets('by logging out offline, the shop says that sharing may show on', (tester) async {
      await openApp(tester);
      shop.server.answer = offline;
      await tester.tap(find.byTooltip('Log out'));
      await wait(tester);
      await tester.tap(find.text('Log out'));
      await wait(tester);
      expect(find.byType(AdminLoginPage), findsNothing);
      expect(find.byType(ShopShell), findsOneWidget);
      expect(find.textContaining('for up to 5 minutes'), findsOneWidget);
      expect(DeliveryTracker.to.note.value, isNull);
      await closeApp(tester);
    });
  });
}
