import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:flutter/foundation.dart' show listEquals;
import 'package:get/get.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/device/native.dart';
import '../../../core/state/watches.dart';
import '../../../core/widgets/feedback.dart';
import '../../../go.dart';
import '../order/order_actions.dart';
import '../tracking/delivery_tracker.dart';
import '../tracking/location_source.dart';
import 'keeps_fresh.dart';
import 'order_text.dart';

const _distance = Distance();

/// Where an order goes, or null when its address has no pin (or was removed with the account).
LatLng? pinOf(AdminOrder order) {
  final pin = order.address.location;
  return pin == null ? null : LatLng(pin.lat.toDouble(), pin.lng.toDouble());
}

/// Metres from [from] to the order's pin, in a straight line.
double? metresTo(AdminOrder order, LatLng? from) {
  final pin = pinOf(order);
  return pin == null || from == null ? null : _distance.as(LengthUnit.Meter, from, pin);
}

/// Nearest first, and orders without a pin last. Keeps the API's order (Express, then by slot)
/// where distances don't decide, such as without the location permission.
List<AdminOrder> nearestFirst(List<AdminOrder> orders, LatLng? from) {
  if (from == null) return orders;
  final sorted = [
    for (final (index, order) in orders.indexed)
      (order, metresTo(order, from) ?? double.infinity, index),
  ];
  sorted.sort((a, b) {
    final byDistance = a.$2.compareTo(b.$2);
    return byDistance != 0 ? byDistance : a.$3.compareTo(b.$3);
  });
  return [for (final (order, _, _) in sorted) order];
}

/// Today's deliveries, what else waits for the admin, and where the admin is.
class DeliveriesController extends GetxController with Watches, KeepsFresh {
  late final open = Resource<List<AdminOrder>>(() async {
    final today = await call(adminApi.adminOrders.adminDeliveriesTodayGet);
    tomorrow.value = today.tomorrow;
    return today.items;
  });

  /// How many open orders are due tomorrow.
  final tomorrow = 0.obs;

  /// Cancelled orders whose UPI payment has to be sent back.
  final refunds = Resource<List<AdminOrder>>(
    () async => (await call(adminApi.adminOrders.adminRefundsGet)).items,
  );

  /// Delivered orders whose UTR isn't checked yet. Those that weren't found stay out: they may
  /// never be paid, and a line that never goes away is soon ignored.
  final unchecked = Resource<List<AdminOrder>>(
    () async =>
        (await call(adminApi.adminOrders.adminPaymentsUnsettledGet)).items.where(toCheck).toList(),
  );

  final delivered = Resource<List<AdminOrder>>(_loadDelivered);

  /// Every page of what was delivered today, whatever day it was due.
  static Future<List<AdminOrder>> _loadDelivered() async {
    final today = indiaToday();
    // By id: a new order can move one to the next page while they load.
    final orders = <String, AdminOrder>{};
    for (var page = 1, more = true; more; page++) {
      final result = await call(
        () => adminApi.adminOrders.adminOrdersGet(
          status: OrderStatus.delivered,
          deliveredOn: today,
          page: page,
        ),
      );
      for (final order in result.items) {
        orders[order.id] = order;
      }
      more = result.hasMore;
    }
    return orders.values.toList();
  }

  /// Delivered or changed with this phone since [delivered] was loaded.
  final _deliveredHere = <AdminOrder>[].obs;

  /// Admin mode has no other list of what happened, so without them new orders would be missed.
  final notificationsOn = true.obs;

  /// The day the lists are for: "2026-12-19".
  final day = indiaToday().obs;

  final here = Rxn<LatLng>();
  final access = Rxn<LocationAccess>();

  /// Where the list was last sorted from. It follows only bigger moves, so that orders don't
  /// swap places under the admin's finger.
  final _sortedFrom = Rxn<LatLng>();

  List<AdminOrder> get orders => nearestFirst(open.data.value ?? const [], _sortedFrom.value);
  bool get byDistance => _sortedFrom.value != null;

  List<AdminOrder> get done {
    final here = {for (final order in _deliveredHere) order.id};
    return [
      ..._deliveredHere.reversed,
      ...?delivered.data.value?.where((order) => !here.contains(order.id)),
    ];
  }

  /// True for a second after orders changed places, so that a tap meant for one of them doesn't
  /// land on another.
  final settling = false.obs;
  List<String> _places = const [];
  Timer? _settled;

  void _checkPlaces(Object? _) {
    final before = _places;
    _places = [for (final order in orders) order.id];
    final stayed =
        _places.length >= before.length && listEquals(_places.sublist(0, before.length), before);
    if (stayed) return;
    settling.value = true;
    _settled?.cancel();
    _settled = Timer(const Duration(seconds: 1), () => settling.value = false);
  }

  @override
  void onClose() {
    _settled?.cancel();
    super.onClose();
  }

  @override
  void onInit() {
    super.onInit();
    watch(ever(open.data, _checkPlaces));
    watch(ever(_sortedFrom, _checkPlaces));
    watch(ever(OrderActions.changed, _changed));
    watch(ever(OrderActions.refused, (_) => refreshNow()));
    watch(
      ever(DeliveryTracker.to.position, (at) {
        if (at != null) _moved(at);
      }),
    );
    refreshNow();
  }

  @override
  void refreshNow() {
    unawaited(reload());
    unawaited(_locate());
    unawaited(Native.notificationsOn().then((on) => notificationsOn.value = on));
  }

  Future<void> reload() async {
    day.value = indiaToday();
    await Future.wait([open.load(), refunds.load(), unchecked.load(), _reloadDone()]);
  }

  Future<void> _reloadDone() async {
    await delivered.load();
    if (isClosed || delivered.loading.value) return; // a newer reload does the rest
    if (delivered.problem.value == null) _deliveredHere.clear();
  }

  /// Opens the website's admin panel at [path]. What was done there shows here at once afterwards.
  Future<void> website([String path = '/admin']) async {
    await Go.adminWebsite(path);
    if (!isClosed) refreshNow();
  }

  /// "Nearest first", or "Show where I am" on the map: asks for the location, or says what to
  /// change in the phone's settings.
  Future<void> useLocation() async {
    final source = LocationSource.to;
    final result = await source.access(ask: true);
    if (isClosed) return;
    access.value = result;
    switch (result) {
      case LocationAccess.ready:
        await _locate();
        if (!isClosed && here.value == null) {
          showMessage("Couldn't find where you are. Try again outdoors.");
        }
      case LocationAccess.off:
        showMessage(
          "Your phone's location is off.",
          action: 'Turn on',
          onAction: source.openLocationSettings,
        );
      case LocationAccess.deniedForever:
        showMessage(
          "AnkitMart isn't allowed to use your location.",
          action: 'Open settings',
          onAction: source.openAppSettings,
        );
      case LocationAccess.denied:
        showMessage('Allow your location to sort by distance and to see yourself on the map.');
    }
  }

  Future<void> _locate() async {
    final result = await LocationSource.to.access(ask: false);
    if (isClosed) return;
    access.value = result;
    if (result != LocationAccess.ready) return _lost();
    if (DeliveryTracker.to.knowsPosition) return; // it already tells us
    final at = await LocationSource.to.current();
    if (isClosed) return;
    at == null ? _lost() : _moved(at);
  }

  /// An old place would show wrong distances after driving on.
  void _lost() => here.value = _sortedFrom.value = null;

  void _moved(LatLng at) {
    here.value = at;
    final before = _sortedFrom.value;
    if (before == null || _distance.as(LengthUnit.Meter, before, at) > 100) _sortedFrom.value = at;
  }

  void _changed(AdminOrder? order) {
    if (order == null) return;
    _deliveredHere.removeWhere((other) => other.id == order.id);
    // One of an earlier day can still change, such as when its payment is checked.
    if (order.status == OrderStatus.delivered && !wasDeliveredEarlier(order)) {
      _deliveredHere.add(order);
    }
    final list = open.data.value;
    if (list != null) {
      open.set([
        for (final other in list)
          if (other.id != order.id) other else if (isOpen(order.status)) order,
      ]);
    }
    unawaited(reload());
  }
}
