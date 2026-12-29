import 'dart:io';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../../core/api/api.dart';
import '../../../../core/api/resource.dart';
import '../../../../core/state/watches.dart';

/// Where the delivery is, for one order. The API only answers while it's out for delivery.
class TrackingController extends GetxController with Watches {
  TrackingController(this.id, {this.onEnded});

  static const every = Duration(seconds: 20);

  final String id;

  /// Called once when the order turns out not to be on its way any more.
  final void Function()? onEnded;

  late final tracking = Resource<Tracking>(_ask);

  /// What became of the order, once there's nothing left to follow. Null while it's on its way.
  final ended = Rxn<OrderStatus>();

  // How old the position was when it arrived, and the time since then. Compared with the API's
  // clock, because a phone's own clock can be minutes off. Not a Stopwatch: on Android it stands
  // still while the phone sleeps.
  Duration _ageOnArrival = Duration.zero;
  DateTime? _arrivedAt;

  /// How old the shown position is.
  Duration get age {
    final arrived = _arrivedAt;
    if (arrived == null) return _ageOnArrival;
    final since = DateTime.now().difference(arrived);
    return since.isNegative ? _ageOnArrival : _ageOnArrival + since;
  }

  @override
  void onInit() {
    super.onInit();
    follow(shopApi.session.loggedIn, (loggedIn) => loggedIn ? load() : tracking.reset());
    load();
  }

  Future<void> load() async {
    if (ended.value != null || !shopApi.session.loggedIn.value) return;
    await tracking.load();
    if (isClosed || tracking.problem.value?.code != ErrorCode.INVALID_STATE) return;
    // Not out for delivery any more. The order says why.
    try {
      final order = await call(() => shopApi.orders.ordersIdGet(id: id));
      if (isClosed || ended.value != null || order.status == OrderStatus.outForDelivery) return;
      ended.value = order.status;
      onEnded?.call();
    } on ApiProblem {
      // Asked again at the next turn.
    }
  }

  Future<Tracking> _ask() => call(() async {
    final response = await shopApi.orders.ordersIdTrackingGet(id: id);
    final updatedAt = response.data?.updatedAt;
    if (updatedAt != null) {
      final age = _apiTime(response.headers.value('date')).difference(updatedAt);
      _ageOnArrival = age.isNegative ? Duration.zero : age;
      _arrivedAt = DateTime.now();
    }
    return response;
  });

  static DateTime _apiTime(String? header) {
    try {
      if (header != null) return HttpDate.parse(header);
    } on HttpException {
      // Not a date: the phone's clock has to do.
    } on FormatException {
      // The same.
    }
    return DateTime.now();
  }
}

/// While there is no position: an order can also go out without anyone sharing one.
const mapLater = 'The map shows here if the delivery person shares their location.';

/// "Updated 20 seconds ago"
String ageText(Duration age) {
  if (age.inSeconds < 5) return 'Updated just now';
  if (age.inSeconds < 60) return 'Updated ${age.inSeconds} seconds ago';
  final minutes = age.inMinutes;
  return 'Updated $minutes ${minutes == 1 ? 'minute' : 'minutes'} ago';
}

/// The phone that shares sends its position every 20 seconds, so by now a few have been missed.
bool isStale(Duration age) => age > const Duration(seconds: 75);
