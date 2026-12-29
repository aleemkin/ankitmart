import 'dart:async';

import 'package:ankitmart/features/admin/admin_home.dart';
import 'package:ankitmart/features/admin/tracking/location_source.dart';
import 'package:ankitmart/features/admin/website_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../fakes/links.dart';
import '../fakes/web_view.dart';
import 'shop.dart';

void main() {
  test("only the website's admin panel opens inside admin mode", () {
    bool inside(String url) => isAdminPanel(Uri.parse(url));
    expect(inside('https://ankitmart.in/admin'), isTrue);
    expect(inside('https://ankitmart.in/admin/products'), isTrue);
    expect(inside('https://ankitmart.in/admin/orders?date=2026-12-19'), isTrue);
    expect(inside('https://ankitmart.in/'), isFalse); // "View shop"
    expect(inside('https://ankitmart.in/administrator'), isFalse);
    expect(inside('http://ankitmart.in/admin'), isFalse);
    expect(inside('https://ankitmart.in.example.com/admin'), isFalse);
    expect(inside('https://ankitmart.in@example.com/admin'), isFalse);
    expect(inside('tel:+919876543210'), isFalse);
  });

  test("Back leaves the website from the admin's first page and from its login", () {
    bool start(String path) => isWebsiteStart(Uri.parse('https://ankitmart.in$path'));
    expect(start('/admin'), isTrue);
    expect(start('/admin/login'), isTrue);
    expect(start('/admin/products'), isFalse);
    expect(isWebsiteStart(Uri.parse('https://example.com/admin')), isFalse);
  });

  group('used by the admin', () {
    late AdminShop shop;
    late FakeWebView web;

    setUp(() async {
      shop = await AdminShop.start();
      web = FakeWebView();
    });

    Future<void> openWebsite(WidgetTester tester) async {
      await shop.open(tester, const AdminHome());
      await tester.tap(find.byKey(const ValueKey(AdminTab.website)));
      await wait(tester);
      expect(web.loaded, ['https://ankitmart.in/admin']);
      expect(find.text('website'), findsOneWidget);
    }

    Future<void> tapClose(WidgetTester tester) async {
      await tester.tap(find.byTooltip('Close the website'));
      await wait(tester);
    }

    testWidgets('what was done on the website shows at once after closing it', (tester) async {
      await openWebsite(tester);
      shop.orders['o1']!['status'] = 'confirmed';
      await tapClose(tester);
      expect(find.text('website'), findsNothing);
      expect(find.text('Mark packed'), findsOneWidget);
    });

    testWidgets('closing asks first when a form is not saved', (tester) async {
      await openWebsite(tester);
      web.answer = (script) async => script.contains('dataset.unsaved');
      await tapClose(tester);
      expect(find.text('Close without saving?'), findsOneWidget);
      await tester.tap(find.text('Go back'));
      await wait(tester);
      expect(find.text('website'), findsOneWidget);
      await tapClose(tester);
      await tester.tap(find.text('Close'));
      await wait(tester);
      expect(find.text('website'), findsNothing);
    });

    testWidgets('a page that hangs or fails cannot keep the admin there', (tester) async {
      await openWebsite(tester);
      web.answer = (_) => Completer<Object>().future;
      await tapClose(tester);
      expect(find.text('website'), findsOneWidget);
      await tester.pump(const Duration(seconds: 1));
      await wait(tester);
      expect(find.text('website'), findsNothing);
      await tester.tap(find.byKey(const ValueKey(AdminTab.website)));
      await wait(tester);
      web.answer = (_) async => throw PlatformException(code: 'gone');
      await tapClose(tester);
      expect(find.text('website'), findsNothing);
    });

    testWidgets("Back goes through the website's pages first", (tester) async {
      await openWebsite(tester);
      web
        ..url = 'https://ankitmart.in/admin/products'
        ..hasHistory = true;
      await tester.binding.handlePopRoute();
      await wait(tester);
      expect(web.wentBack, 1);
      expect(find.text('website'), findsOneWidget);
      web.url = 'https://ankitmart.in/admin';
      await tester.binding.handlePopRoute();
      await wait(tester);
      expect(find.text('website'), findsNothing);
    });

    testWidgets('"View shop" does not take the place of the admin panel', (tester) async {
      final links = FakeLinks();
      await openWebsite(tester);
      Future<NavigationDecision> go(String url) async =>
          await web.onNavigation(NavigationRequest(url: url, isMainFrame: true));
      expect(await go('https://ankitmart.in/admin/orders'), NavigationDecision.navigate);
      expect(await go('https://ankitmart.in/'), NavigationDecision.prevent);
      await wait(tester);
      expect(links.opened, ['https://ankitmart.in/']);
    });

    testWidgets("only the shop's website learns where the phone is", (tester) async {
      expect(await mayLocate('https://ankitmart.in/'), isTrue);
      expect(await mayLocate('https://example.com/'), isFalse);
      shop.location.allowed = LocationAccess.denied;
      expect(await mayLocate('https://ankitmart.in/'), isFalse);
    });
  });
}
