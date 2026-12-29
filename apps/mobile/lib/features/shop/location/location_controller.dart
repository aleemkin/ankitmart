import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/widgets.dart';
import 'package:get/get.dart';

import '../../../core/api/api.dart';
import '../../../core/api/resource.dart';
import '../../../core/state/delivery_location.dart';
import '../../../core/widgets/feedback.dart';
import '../account/addresses/addresses_controller.dart';
import '../account/rules.dart';
import 'nearest_area.dart';
import 'phone_position.dart';

/// Finds the customer's delivery area: from the phone's position, by name or pincode, or from a
/// saved address. Only an area the shop delivers to can be chosen.
class LocationController extends GetxController {
  LocationController({required this.onChosen});

  /// Called once a location is set, to close the sheet.
  final VoidCallback onChosen;

  final areas = Resource<ServedAreaList>(() => call(shopApi.catalog.pincodesGet));
  final saved = AddressesController();
  final search = TextEditingController();

  /// The search text, ready to compare: a pincode without spaces ("400 001"), or a name.
  final query = ''.obs;
  final problem = Rxn<PositionProblem>();

  /// Why the chosen place can't be delivered to.
  final notServed = Rxn<String>();
  final checking = false.obs;
  final detecting = false.obs;
  late final Worker _onResume;

  @override
  void onInit() {
    super.onInit();
    saved.onStart();
    areas.load();
    _onResume = ever(AppResume.to.count, (_) => areas.load());
  }

  @override
  void onClose() {
    _onResume.dispose();
    saved.onDelete();
    search.dispose();
    super.onClose();
  }

  /// The areas that match the search, all of them while it's empty. The current one comes first.
  List<ServedArea> get matches {
    final text = query.value;
    final current = DeliveryLocation.to.pincode;
    final found = [
      for (final area in areas.data.value?.items ?? const <ServedArea>[])
        if (area.area.toLowerCase().contains(text) || area.code.startsWith(text)) area,
    ];
    return [
      ...found.where((area) => area.code == current),
      ...found.where((area) => area.code != current),
    ];
  }

  void type(String text) {
    final unspaced = text.replaceAll(RegExp(r'\s'), '');
    query.value = RegExp(r'^\d+$').hasMatch(unspaced) ? unspaced : text.trim().toLowerCase();
    problem.value = null;
    notServed.value = null;
  }

  void clearSearch() {
    search.clear();
    type('');
  }

  /// What's wrong with digits that aren't a pincode, or null when it's not only digits.
  String? get pincodeMistake {
    final text = query.value;
    if (!RegExp(r'^\d+$').hasMatch(text)) return null;
    return text.length < 6
        ? 'Type all 6 digits of your pincode.'
        : "Check the pincode: it has 6 digits and doesn't start with 0.";
  }

  void submit() {
    final found = matches;
    if (Rules.isPincode(query.value)) {
      choose(query.value, typed: found.isEmpty);
      return;
    }
    if (query.value.isNotEmpty && found.length == 1) {
      choose(found.single.code);
      return;
    }
    final mistake = found.isEmpty ? pincodeMistake : null;
    _fail(
      mistake ??
          (areas.data.value == null
              ? "Our areas haven't loaded. Type your 6-digit pincode instead."
              : found.isEmpty
              ? "We couldn't find that area. Try your 6-digit pincode."
              : 'Pick your area from the list.'),
    );
  }

  /// [typed]: any pincode, which may never have been ours. [detected]: our guess from the phone's
  /// position, so the customer is told so. [address]: the saved address they tapped.
  Future<void> choose(
    String pincode, {
    bool typed = false,
    bool detected = false,
    Address? address,
  }) async {
    if (checking.value) return;
    checking.value = true;
    problem.value = null;
    notServed.value = null;
    try {
      final result = await call(() => shopApi.catalog.pincodesCheckCodeGet(code: pincode));
      if (isClosed) return;
      if (!result.serviceable) {
        clearSearch();
        notServed.value = typed
            ? "We don't deliver to $pincode yet"
            : "We're not delivering to $pincode right now";
        return;
      }
      final area = result.area ?? '';
      final place = area.isEmpty ? pincode : '$area, $pincode';
      onChosen();
      DeliveryLocation.to.choose(pincode, area, addressId: address?.id);
      showMessage(
        detected
            ? 'Nearest area we deliver to: $place. Not yours? Change it at the top.'
            : 'Delivering to ${address == null ? place : '${address.label}, ${address.line1}'}',
      );
    } on ApiProblem catch (error) {
      if (!isClosed) _fail(error.message);
    } finally {
      checking.value = false;
    }
  }

  /// Finds the phone's position and picks the nearest area the shop delivers to.
  Future<void> detect() async {
    if (detecting.value) return;
    detecting.value = true;
    problem.value = null;
    try {
      final here = await phonePosition();
      if (areas.data.value == null) await areas.load();
      if (isClosed) return;
      final served = areas.data.value?.items;
      if (served == null) {
        _fail("Couldn't load the areas we deliver to. Check your internet and try again.");
      } else if (served.isEmpty) {
        _fail("We're not delivering anywhere right now. Please check back later.");
      } else if (nearestArea(LatLng(lat: here.lat, lng: here.lng), served) case final area?) {
        await choose(area.code, detected: true);
      } else {
        // Not "we don't deliver there": the area may just have no pin on the map yet.
        _fail(
          "We couldn't match your location to an area we deliver to. "
          'Search your area or pincode.',
        );
      }
    } on PositionProblem catch (error) {
      if (!isClosed) problem.value = error.followedBy('You can also search your area.');
    } finally {
      detecting.value = false;
    }
  }

  void _fail(String message) => problem.value = PositionProblem(message);
}
