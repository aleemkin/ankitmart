import 'dart:async';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/api/login.dart';
import 'package:ankitmart/core/device/push.dart';
import 'package:ankitmart/core/api/resource.dart';
import 'package:ankitmart/features/admin/order/admin_order_page.dart';
import 'package:dio/dio.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

import '../../fakes/admin.dart';
import '../../helpers.dart';

class _FakePush implements PushSource {
  String? now = 'token-1';
  int deleted = 0;
  bool online = true;
  final fresh = StreamController<String>.broadcast();
  final messages = StreamController<RemoteMessage>.broadcast();
  final taps = StreamController<RemoteMessage>.broadcast();

  @override
  Future<String?> token() async => now;
  @override
  Future<void> deleteToken() async {
    if (!online) throw Exception('offline');
    deleted++;
  }

  @override
  Stream<String> get newTokens => fresh.stream;
  @override
  Stream<RemoteMessage> get received => messages.stream;
  @override
  Stream<RemoteMessage> get tapped => taps.stream;
  @override
  Future<RemoteMessage?> opening() async => null;
}

void main() {
  RemoteMessage message(String type) => RemoteMessage(
    data: {'type': type, 'orderId': 'o1'},
    notification: const RemoteNotification(title: 'New order', body: 'New order AM-7K3F9Q'),
  );

  Future<_FakePush> usePush() async {
    final source = _FakePush();
    await Get.delete<Push>(force: true);
    Get.put(Push(source: source), permanent: true);
    return source;
  }

  testWidgets('sends the token to the admin account once, and a new one again', (tester) async {
    final (:server, location: _) = await startAdmin();
    server.answer = (_) => (status: 200, body: {'ok': true});
    final source = await usePush();
    unawaited(Push.to.register());
    await tester.pump(const Duration(seconds: 1));
    unawaited(Push.to.register());
    await tester.pump(const Duration(seconds: 1));
    expect(Push.to.token, 'token-1');
    expect(server.sent('POST', '/admin/fcm-token'), [
      {'token': 'token-1'},
    ]);
    source.fresh.add('token-2');
    await tester.pump(const Duration(milliseconds: 10));
    await tester.pump(const Duration(milliseconds: 10));
    expect(server.sent('POST', '/admin/fcm-token').last, {'token': 'token-2'});
  });

  testWidgets('a login never waits long for it, and it never throws', (tester) async {
    final (:server, location: _) = await startAdmin();
    server.answer = (_) => Completer<Answer>().future;
    await usePush();
    var ready = false;
    unawaited(Push.to.register().then((_) => ready = true));
    await tester.pump(const Duration(seconds: 5));
    expect(ready, isTrue);
    await tester.pump(const Duration(minutes: 1));
  });

  testWidgets('without Firebase there is no token', (tester) async {
    await startAdmin();
    await Push.to.register();
    expect(Push.to.token, isNull);
    await tester.pump(const Duration(seconds: 1));
  });

  testWidgets('a message on screen can be opened, and tells pages to load again', (tester) async {
    final (:server, location: _) = await startAdmin();
    server.answer = (RequestOptions request) =>
        (status: 200, body: request.path.contains('orders') ? orderJson() : {'ok': true});
    final source = await usePush();
    await pumpPage(tester, const Scaffold(body: Text('page')));
    source.messages.add(message('new_order'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(Push.to.received.value, 1);
    expect(find.text('New order AM-7K3F9Q'), findsOneWidget);
    await tester.tap(find.text('Open'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(AdminOrderPage), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('a logout the API heard about keeps the token', (tester) async {
    final (:server, location: _) = await startAdmin();
    server.answer = (_) => (status: 200, body: {'ok': true});
    final source = await usePush();
    unawaited(Push.to.register());
    await tester.pump(const Duration(seconds: 1));
    unawaited(logoutAdmin());
    await tester.pump(const Duration(seconds: 1));
    expect(adminApi.session.loggedIn.value, isFalse);
    expect(source.deleted, 0);
    await tester.pump(const Duration(seconds: 10));
  });

  testWidgets('after a logout offline the token is deleted as soon as it can be', (tester) async {
    final (:server, location: _) = await startAdmin();
    server.answer = (_) => (status: 200, body: {'ok': true});
    final source = await usePush();
    unawaited(Push.to.register());
    await tester.pump(const Duration(seconds: 1));
    server.answer = offline;
    source.online = false;
    unawaited(logoutAdmin());
    await tester.pump(const Duration(seconds: 1));
    expect(adminApi.session.loggedIn.value, isFalse);
    expect(source.deleted, 0);
    source.online = true;
    AppResume.to.count.value++;
    await tester.pump(const Duration(seconds: 1));
    AppResume.to.count.value++;
    await tester.pump(const Duration(seconds: 1));
    expect(source.deleted, 1);
    expect(Push.to.token, isNull);
    await tester.pump(const Duration(seconds: 10));
  });

  testWidgets("the admin's messages open nothing after logging out", (tester) async {
    await startAdmin();
    final source = await usePush();
    await adminApi.session.clear();
    await pumpPage(tester, const Scaffold(body: Text('page')));
    source.taps.add(message('new_order'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('page'), findsOneWidget);
  });
}
