import 'dart:async';

import 'package:ankitmart/core/api/api.dart';
import 'package:ankitmart/core/api/resource.dart';
import 'package:ankitmart/core/state/store.dart';
import 'package:ankitmart/features/admin/tracking/delivery_tracker.dart';
import 'package:ankitmart/features/admin/tracking/location_source.dart';
import 'package:dio/dio.dart' show RequestOptions;
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';

import '../fakes/admin.dart';

const keep = (status: 200, body: {'keepSharing': true});
const done = (status: 200, body: {'keepSharing': false});

/// The orders that are out for delivery.
Answer out(List<Map<String, dynamic>> orders) => (
  status: 200,
  body: {'items': orders, 'page': 1, 'pageSize': 20, 'total': orders.length, 'hasMore': false},
);

/// One order is out for delivery, and the API takes every position.
Answer usual(RequestOptions request) =>
    request.method == 'GET' ? out([orderJson(status: 'out_for_delivery')]) : keep;

const post = 'POST';
const path = '/admin/location';

void main() {
  late FakeServer server;
  late FakeLocation location;
  late DeliveryTracker tracker;
  late int asked;
  late FutureOr<bool> takeOver;

  Future<void> start(WidgetTester tester) async {
    (:server, :location) = await startAdmin();
    server.answer = usual;
    asked = 0;
    takeOver = false;
    tracker = Get.put(
      DeliveryTracker(
        askTakeOver: () async {
          asked++;
          return takeOver;
        },
      ),
    );
    unawaited(tracker.start());
    await settle(tester);
    server.requests.clear(); // it asked whether an order is out for delivery
  }

  Future<void> firstPosition(WidgetTester tester) async {
    location.moveTo(19, 72);
    await settle(tester);
  }

  /// Ends the timer, which a test may not leave behind.
  Future<void> finish(WidgetTester tester) async {
    server.answer = (_) => (status: 200, body: {'ok': true});
    unawaited(tracker.stop());
    await settle(tester);
    await tester.pump(const Duration(seconds: 30));
    expect(tracker.state.value, Sharing.off);
    expect(location.listeners, 0);
  }

  testWidgets('sends the first position at once, then every 20 seconds, also standing still', (
    tester,
  ) async {
    await start(tester);
    expect(tracker.state.value, Sharing.starting);
    expect(server.requests, isEmpty);

    await firstPosition(tester);
    expect(tracker.state.value, Sharing.on);
    expect(server.sent(post, path), [
      {'lat': 19, 'lng': 72},
    ]);

    // Moves in between wait for their turn, and only the newest is sent.
    location.moveTo(19.1, 72.1);
    location.moveTo(19.2, 72.2);
    await tester.pump(const Duration(seconds: 10));
    expect(server.requests, hasLength(1));
    await tester.pump(const Duration(seconds: 10));
    await settle(tester);
    expect(server.sent(post, path).last, {'lat': 19.2, 'lng': 72.2});

    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(server.requests, hasLength(3));
    expect(server.sent(post, path).last, {'lat': 19.2, 'lng': 72.2});
    await finish(tester);
  });

  testWidgets('never has two requests on their way', (tester) async {
    await start(tester);
    final slow = Completer<Answer>();
    server.answer = (_) => slow.future;
    await firstPosition(tester);
    await tester.pump(const Duration(seconds: 65));
    expect(server.requests, hasLength(1));
    slow.complete(keep);
    await settle(tester);
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(server.requests, hasLength(2));
    expect(server.mostOpen, 1);
    await finish(tester);
  });

  testWidgets('takes over only after a yes, and says so with one position', (tester) async {
    await start(tester);
    takeOver = true;
    server.answer = (request) => server.requests.last.body.toString().contains('takeOver: true')
        ? keep
        : refusal(409, 'SHARING_ELSEWHERE');
    await firstPosition(tester);
    expect(asked, 1);
    expect(tracker.state.value, Sharing.on);

    server.answer = (_) => keep;
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(server.sent(post, path), [
      {'lat': 19, 'lng': 72},
      {'lat': 19, 'lng': 72, 'takeOver': true},
      {'lat': 19, 'lng': 72},
    ]);
    await finish(tester);
  });

  testWidgets('sends nothing while asking, and stops after a no', (tester) async {
    await start(tester);
    final answer = Completer<bool>();
    takeOver = answer.future;
    server.answer = (_) => refusal(409, 'SHARING_ELSEWHERE');
    await firstPosition(tester);
    await tester.pump(const Duration(seconds: 60));
    expect(server.requests, hasLength(1));
    expect(asked, 1);
    answer.complete(false);
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(location.listeners, 0);
    await tester.pump(const Duration(seconds: 60));
    expect(server.requests, hasLength(1));
  });

  testWidgets('a phone that was replaced stops and never takes over by itself', (tester) async {
    await start(tester);
    takeOver = true;
    await firstPosition(tester);
    server.answer = (_) => refusal(409, 'SHARING_ELSEWHERE');
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(tracker.note.value?.text, contains('Another phone is sharing now'));
    expect(asked, 0);
    expect(location.listeners, 0);
    expect(server.requests.map((request) => request.method), everyElement(post));
  });

  testWidgets('stops by itself when no order is left', (tester) async {
    await start(tester);
    await firstPosition(tester);
    server.answer = (_) => done;
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(tracker.note.value?.text, 'No order is out for delivery any more, so sharing stopped.');
    expect(location.listeners, 0);
  });

  testWidgets('says what to do when no order is out for delivery yet', (tester) async {
    await start(tester);
    server.answer = (_) => done;
    await firstPosition(tester);
    expect(tracker.state.value, Sharing.off);
    expect(tracker.note.value?.text, startsWith('No order is out for delivery.'));
  });

  testWidgets('keeps trying without internet', (tester) async {
    await start(tester);
    await firstPosition(tester);
    final sent = tracker.lastSent.value;
    server.answer = offline;
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.state.value, Sharing.on);
    expect(tracker.trouble.value, SharingTrouble.noAnswer);
    expect(tracker.lastSent.value, sent);
    server.answer = (_) => keep;
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.trouble.value, isNull);
    await finish(tester);
  });

  testWidgets('sends no old position while the location is off', (tester) async {
    await start(tester);
    await firstPosition(tester);
    location.switchOff();
    await tester.pump(const Duration(seconds: 40));
    expect(tracker.trouble.value, SharingTrouble.locationOff);
    expect(server.sent(post, path), hasLength(1));
    location.moveTo(19.5, 72.5);
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.trouble.value, isNull);
    expect(server.sent(post, path), hasLength(2));
    await finish(tester);
  });

  testWidgets("uses the phone's GPS when Google's location service gives up", (tester) async {
    await start(tester);
    location.switchOff();
    await settle(tester);
    expect(location.gpsOnly, [false, true]);
    expect(location.listeners, 1);
    expect(tracker.trouble.value, isNull);
    await firstPosition(tester);
    expect(tracker.state.value, Sharing.on);
    expect(server.sent(post, path), hasLength(1));
    await finish(tester);
  });

  testWidgets('says the location is off when it really is, and goes on once it is back', (
    tester,
  ) async {
    await start(tester);
    location.allowed = LocationAccess.off;
    location.switchOff();
    await settle(tester);
    expect(tracker.trouble.value, SharingTrouble.locationOff);
    expect(location.gpsOnly, [false]);
    location.allowed = LocationAccess.ready;
    AppResume.to.count.value++;
    await settle(tester);
    expect(location.gpsOnly, [false, true]);
    await firstPosition(tester);
    expect(tracker.state.value, Sharing.on);
    await finish(tester);
  });

  testWidgets('stops after the last delivery, also while the location is off', (tester) async {
    await start(tester);
    await firstPosition(tester);
    location.switchOff();
    server.answer = (request) =>
        request.method == 'GET' ? out([]) : (status: 200, body: {'ok': true});
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(tracker.note.value?.text, startsWith('No order is out for delivery any more'));
    expect(server.sent('DELETE', path), hasLength(1));
    expect(location.listeners, 0);
  });

  testWidgets('Stop waits for the position on its way, then tells the API', (tester) async {
    await start(tester);
    final slow = Completer<Answer>();
    server.answer = (request) =>
        request.method == 'DELETE' ? (status: 200, body: {'ok': true}) : slow.future;
    await firstPosition(tester);
    unawaited(tracker.stop());
    await settle(tester);
    expect(tracker.state.value, Sharing.stopping);
    expect(location.listeners, 0);
    expect(server.sent('DELETE', path), isEmpty);
    slow.complete(keep);
    await settle(tester);
    expect(server.sent('DELETE', path), hasLength(1));
    expect(tracker.state.value, Sharing.off);
  });

  testWidgets("Stop ends sharing here even if the API can't be told", (tester) async {
    await start(tester);
    await firstPosition(tester);
    server.answer = offline;
    unawaited(tracker.stop());
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(tracker.note.value?.text, contains('for up to 5 minutes'));
  });

  testWidgets('stops when the admin login ends', (tester) async {
    await start(tester);
    await firstPosition(tester);
    await adminApi.session.clear();
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(location.listeners, 0);
  });

  testWidgets('stops when Android ends the location service', (tester) async {
    await start(tester);
    await firstPosition(tester);
    server.answer = (_) => (status: 200, body: {'ok': true});
    unawaited(location.die());
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(tracker.note.value?.text, startsWith('Android stopped'));
    expect(server.sent('DELETE', path), hasLength(1));
  });

  testWidgets('says at once that no order is out for delivery, without asking for the location', (
    tester,
  ) async {
    await start(tester);
    await finish(tester);
    location
      ..allowed = LocationAccess.denied
      ..gpsOnly.clear();
    server.answer = (_) => out([]);
    unawaited(tracker.start());
    await settle(tester);
    expect(tracker.state.value, Sharing.off);
    expect(tracker.note.value?.text, startsWith('No order is out for delivery. Mark one'));
    expect(location.gpsOnly, isEmpty);
  });

  testWidgets('a slow answer about the orders does not hold up the start for long', (tester) async {
    await start(tester);
    await finish(tester);
    final slow = Completer<Answer>();
    server.answer = (request) => request.method == 'GET' ? slow.future : keep;
    unawaited(tracker.start());
    await tester.pump(const Duration(seconds: 3));
    await settle(tester);
    expect(location.listeners, 1);
    slow.complete(out([])); // too late to matter
    await firstPosition(tester);
    expect(tracker.state.value, Sharing.on);
    await finish(tester);
  });

  testWidgets('stops sending a place the phone no longer confirms', (tester) async {
    await start(tester);
    await firstPosition(tester);
    for (var i = 0; i < 5; i++) {
      await tester.pump(const Duration(seconds: 20));
      await settle(tester);
    }
    expect(server.sent(post, path), hasLength(6));
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.trouble.value, SharingTrouble.noPosition);
    expect(tracker.state.value, Sharing.on);
    expect(server.sent(post, path), hasLength(6));
    location.moveTo(19, 72); // the same place is news too
    await tester.pump(const Duration(seconds: 20));
    await settle(tester);
    expect(tracker.trouble.value, isNull);
    expect(server.sent(post, path), hasLength(7));
    await finish(tester);
  });

  group('after Android closed the app while sharing', () {
    Future<void> restart(WidgetTester tester, {required FutureOr<Answer> Function() orders}) async {
      (:server, :location) = await startAdmin(prefs: {'sharing_location': 'true'});
      server.answer = (request) =>
          request.method == 'GET' ? orders() : (status: 200, body: {'ok': true});
      tracker = Get.put(DeliveryTracker());
      await settle(tester);
    }

    testWidgets('says so, and takes the old place away from the customers', (tester) async {
      await restart(tester, orders: () => out([orderJson(status: 'out_for_delivery')]));
      expect(tracker.note.value?.text, startsWith('Sharing stopped because the app was closed.'));
      expect(server.sent('DELETE', path), hasLength(1));
      // Only once.
      tracker.note.value = null;
      AppResume.to.count.value++;
      await settle(tester);
      expect(tracker.note.value, isNull);
      expect(server.sent('DELETE', path), hasLength(1));
    });

    testWidgets('says nothing when no order is out for delivery any more', (tester) async {
      await restart(tester, orders: () => out([]));
      expect(tracker.note.value, isNull);
      expect(server.sent('DELETE', path), hasLength(1));
    });

    testWidgets('a logout forgets it, so the next login hears nothing old', (tester) async {
      await restart(tester, orders: () => refusal(500, 'INTERNAL'));
      await adminApi.session.clear();
      await settle(tester);
      server.requests.clear();
      server.answer = (request) => request.method == 'GET'
          ? out([orderJson(status: 'out_for_delivery')])
          : (status: 200, body: {'ok': true});
      AppResume.to.count.value++;
      await settle(tester);
      expect(server.sent('DELETE', path), isEmpty, reason: 'nobody is logged in');
      await adminApi.session.signIn(accessToken: 'token', refreshToken: 'refresh');
      AppResume.to.count.value++;
      await settle(tester);
      expect(tracker.note.value, isNull);
    });

    testWidgets('asks again when it had no internet', (tester) async {
      await restart(tester, orders: () => refusal(500, 'INTERNAL'));
      expect(tracker.note.value, isNull);
      server.answer = (request) => request.method == 'GET'
          ? out([orderJson(status: 'out_for_delivery')])
          : (status: 200, body: {'ok': true});
      AppResume.to.count.value++;
      await settle(tester);
      expect(tracker.note.value?.text, startsWith('Sharing stopped because the app was closed.'));
    });
  });

  testWidgets('remembers on the phone that it is sharing, until it ends', (tester) async {
    await start(tester);
    Object? saved() => Get.find<Store>().read('sharing_location', (json) => json);
    expect(saved(), isNull);
    await firstPosition(tester);
    expect(saved(), isTrue);
    await finish(tester);
    expect(saved(), isNull);
  });

  testWidgets('the note of an ended login is gone after the next one', (tester) async {
    await start(tester);
    await firstPosition(tester);
    await adminApi.session.clear();
    await settle(tester);
    expect(tracker.note.value, loginEnded);
    await adminApi.session.signIn(accessToken: 'token', refreshToken: 'refresh');
    await settle(tester);
    expect(tracker.note.value, isNull);
  });

  testWidgets('explains what to change when the location is not available', (tester) async {
    await start(tester);
    await finish(tester);
    for (final (access, fix) in [
      (LocationAccess.off, SharingFix.location),
      (LocationAccess.denied, null),
      (LocationAccess.deniedForever, SharingFix.app),
    ]) {
      location.allowed = access;
      unawaited(tracker.start());
      await settle(tester);
      expect(tracker.state.value, Sharing.off);
      expect(tracker.note.value, isNotNull);
      expect(tracker.note.value?.fix, fix);
      expect(location.listeners, 0);
    }
  });
}

/// Lets answers arrive without moving the clock noticeably.
Future<void> settle(WidgetTester tester) async {
  for (var i = 0; i < 12; i++) {
    await tester.pump(const Duration(milliseconds: 1));
  }
}
