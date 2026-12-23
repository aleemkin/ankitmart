import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart' hide LatLng;
import 'package:get/get.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/api.dart';
import '../../../core/resource.dart';
import '../../../core/widgets/feedback.dart';
import '../tracking/delivery_tracker.dart';
import '../tracking/location_source.dart';
import '../../../core/watches.dart';
import 'keeps_fresh.dart';
import 'order_actions.dart';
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

/// Today's deliveries, and where the admin is.
class DeliveriesController extends GetxController with Watches, KeepsFresh {
  final open = Resource<List<AdminOrder>>(
    () async => (await call(adminApi.adminOrders.adminDeliveriesTodayGet)).items,
  );
  final _delivered = Resource<List<AdminOrder>>(_loadDelivered);

  /// Every page of what was due today and is delivered.
  static Future<List<AdminOrder>> _loadDelivered() async {
    final date = indiaToday();
    // By id: a new order can move one to the next page while they load.
    final orders = <String, AdminOrder>{};
    for (var page = 1, more = true; more; page++) {
      final result = await call(
        () => adminApi.adminOrders.adminOrdersGet(
          status: OrderStatus.delivered,
          date: date,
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

  /// Delivered with this phone today and not in [_delivered]: it isn't loaded again yet, or they
  /// were due on another day.
  final _deliveredHere = <AdminOrder>[].obs;

  final here = Rxn<LatLng>();
  final access = Rxn<LocationAccess>();
  final showMap = false.obs;

  /// Where the list was last sorted from. It follows only bigger moves, so that orders don't
  /// swap places under the admin's finger.
  final _sortedFrom = Rxn<LatLng>();

  List<AdminOrder> get orders => nearestFirst(open.data.value ?? const [], _sortedFrom.value);
  bool get byDistance => _sortedFrom.value != null;

  List<AdminOrder> get done {
    final here = {for (final order in _deliveredHere) order.id};
    return [
      ..._deliveredHere.reversed,
      ...?_delivered.data.value?.where((order) => !here.contains(order.id)),
    ];
  }

  @override
  void onInit() {
    super.onInit();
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
  }

  Future<void> reload() async {
    _deliveredHere.removeWhere(wasDeliveredEarlier);
    await Future.wait([open.load(), _reloadDone()]);
  }

  Future<void> _reloadDone() async {
    await _delivered.load();
    if (isClosed || _delivered.loading.value) return; // a newer reload does the rest
    if (_delivered.problem.value == null) {
      final loaded = {for (final order in _delivered.data.value!) order.id};
      _deliveredHere.removeWhere((order) => loaded.contains(order.id));
    }
    await Future.wait(_deliveredHere.toList().map(_reloadHere));
  }

  Future<void> _reloadHere(AdminOrder old) async {
    try {
      final fresh = await call(() => adminApi.adminOrders.adminOrdersIdGet(id: old.id));
      // Not found when it changed here meanwhile: then that copy is newer.
      final index = _deliveredHere.indexWhere((order) => identical(order, old));
      if (index >= 0) _deliveredHere[index] = fresh;
    } on ApiProblem catch (_) {} // the next reload tries again
  }

  /// "Sort by nearest": asks for the location, or opens the settings that allow it.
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
        await source.openLocationSettings();
      case LocationAccess.deniedForever:
        await source.openAppSettings();
      case LocationAccess.denied:
        break;
    }
  }

  Future<void> _locate() async {
    if (DeliveryTracker.to.position.value != null) return; // it already tells us
    final result = await LocationSource.to.access(ask: false);
    if (isClosed) return;
    access.value = result;
    if (result != LocationAccess.ready) return;
    final at = await LocationSource.to.current();
    if (at != null && !isClosed) _moved(at);
  }

  void _moved(LatLng at) {
    here.value = at;
    final before = _sortedFrom.value;
    if (before == null || _distance.as(LengthUnit.Meter, before, at) > 100) _sortedFrom.value = at;
  }

  void _changed(AdminOrder? order) {
    if (order == null) return;
    _deliveredHere.removeWhere((other) => other.id == order.id);
    if (order.status == OrderStatus.delivered) _deliveredHere.add(order);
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
