import 'dart:async';

import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart' show Response;
import 'package:flutter/widgets.dart';
import 'package:get/get.dart' hide Response;

import '../../../../core/api/api.dart';
import '../../../../core/env.dart';
import '../../../../core/state/delivery_location.dart';
import '../../../../core/state/shop.dart';
import '../../../../core/state/watches.dart';
import '../../../../core/widgets/feedback.dart';
import '../../../../go.dart';
import '../forget_customer.dart';
import '../rules.dart';

/// What the form opens with: the saved address, or for a new one what's already known.
class AddressDraft {
  const AddressDraft({
    this.saved,
    required this.owner,
    required this.name,
    required this.phone,
    required this.pincode,
    required this.pin,
    required this.isDefault,
  });

  final Address? saved;

  /// The id of the customer who opened the form; null if it isn't known.
  final String? owner;
  final String name, phone, pincode;

  /// Where the map opens.
  final LatLng pin;
  final bool isDefault;

  /// Whether somebody else has logged in over the open form. What's in it isn't theirs then.
  bool get isSomebodyElses => owner != null && lastCustomer != null && lastCustomer != owner;

  /// Null when the address [id] doesn't exist any more.
  static Future<AddressDraft?> load(String? id) async {
    final addresses = (await call(shopApi.account.addressesGet)).items;
    if (id != null) {
      final saved = addresses.firstWhereOrNull((address) => address.id == id);
      if (saved == null) return null;
      return AddressDraft(
        saved: saved,
        owner: Shop.to.me.data.value?.id ?? lastCustomer,
        name: saved.name,
        phone: saved.phone,
        pincode: saved.pincode,
        pin: saved.location,
        isDefault: saved.isDefault,
      );
    }
    if (Shop.to.me.data.value == null) await Shop.to.me.load();
    final me = Shop.to.me.data.value;
    final chosen = DeliveryLocation.to.pincode;
    return AddressDraft(
      owner: me?.id ?? lastCustomer,
      name: me?.name ?? '',
      phone: me?.phone ?? '',
      pincode: chosen ?? '',
      pin: await _pinOf(chosen) ?? LatLng(lat: Env.mapLat, lng: Env.mapLng),
      isDefault: addresses.isEmpty,
    );
  }

  /// A new address opens the map at the chosen area, or at another one if the shop hasn't pinned
  /// that: still the right part of town. If the areas can't load, carry on without.
  static Future<LatLng?> _pinOf(String? pincode) async {
    try {
      final areas = (await call(shopApi.catalog.pincodesGet)).items;
      return areas.firstWhereOrNull((area) => area.code == pincode)?.pin ??
          areas.firstWhereOrNull((area) => area.pin != null)?.pin;
    } on ApiProblem {
      return null;
    }
  }
}

/// The fields in the order they're on the page. The names are the API's.
enum AddressField { location, line1, landmark, pincode, name, phone, label }

/// The address form: what's typed, what's wrong with it, and saving it.
class AddressFormController extends GetxController with Watches {
  AddressFormController(this.draft, {required this.onSaved, required this.onInvalid});

  final AddressDraft draft;
  final void Function(String id) onSaved;

  /// Called with the first field that has an error, to bring it into view.
  final void Function(AddressField field) onInvalid;

  late final line1 = TextEditingController(text: draft.saved?.line1);
  late final landmark = TextEditingController(text: draft.saved?.landmark);
  late final pincode = TextEditingController(text: draft.pincode);
  late final name = TextEditingController(text: draft.name);
  late final phone = TextEditingController(text: mobileDigits(draft.phone));
  late final label = TextEditingController(text: draft.saved?.label ?? 'Home');
  late final isDefault = draft.isDefault.obs;
  late LatLng pin = draft.pin;

  /// A new address needs the pin placed on purpose, not left where the map opened.
  late bool _pinPlaced = !isNew;

  final errors = <AddressField, String>{}.obs;
  final saving = false.obs;

  /// A valid pincode the shop doesn't deliver to. The address can still be saved.
  final notServed = Rxn<String>();

  bool get isNew => draft.saved == null;

  @override
  void onInit() {
    super.onInit();
    // A new customer who logs in over the open form gives their name only after it has loaded.
    follow(Shop.to.me.data, (me) {
      if (isNew && name.text.isEmpty) name.text = me?.name ?? '';
    });
    unawaited(checkPincode());
  }

  @override
  void onClose() {
    for (final field in [line1, landmark, pincode, name, phone, label]) {
      field.dispose();
    }
    super.onClose();
  }

  void placePin(LatLng position) {
    pin = position;
    _pinPlaced = true;
    clearError(AddressField.location);
  }

  /// The map went to a place that is too rough for a door, so the pin has to be placed (again).
  void unplacePin() => _pinPlaced = false;

  void clearError(AddressField field) => errors.remove(field);

  Future<void> checkPincode() async {
    notServed.value = null;
    final code = pincode.text;
    if (!Rules.isPincode(code)) return;
    try {
      final result = await call(() => shopApi.catalog.pincodesCheckCodeGet(code: code));
      if (!isClosed && pincode.text == code && !result.serviceable) notServed.value = code;
    } on ApiProblem {
      return; // only a hint; checkout checks it again
    }
  }

  Map<AddressField, String> _check() => {
    AddressField.location: ?_pinPlaced
        ? null
        : 'Move the map so the pin is on your door, or use your current location',
    AddressField.line1: ?Rules.line1(line1.text),
    AddressField.pincode: ?Rules.pincode(pincode.text),
    AddressField.name: ?Rules.name(name.text),
    AddressField.phone: ?Rules.mobile(phone.text),
    AddressField.label: ?Rules.label(label.text),
  };

  void _show(Map<AddressField, String> found) {
    errors.assignAll(found);
    onInvalid(AddressField.values.firstWhere(found.containsKey));
  }

  Future<void> save() async {
    if (saving.value) return;
    final wrong = _check();
    if (wrong.isNotEmpty) return _show(wrong);
    errors.clear();
    // The message that the login has ended is easily missed, and without one nothing can be saved.
    if (!shopApi.session.loggedIn.value && (!await Go.login() || isClosed)) return;
    if (draft.isSomebodyElses) return; // the page starts again for them
    saving.value = true;
    try {
      final address = await call(isNew ? _create : _update);
      showMessage(isNew ? 'Address saved' : 'Address updated');
      if (!isClosed) onSaved(address.id);
    } on ApiProblem catch (problem) {
      if (isClosed) return;
      final issues = {for (final field in AddressField.values) field: ?problem.issue(field.name)};
      if (issues.isEmpty) return showProblem(problem);
      _show(issues);
    } finally {
      saving.value = false;
    }
  }

  // An empty landmark is sent too: left out, the API would keep the old one.
  Future<Response<Address>> _create() => shopApi.account.addressesPost(
    addressInput: AddressInput(
      label: label.text.trim(),
      name: name.text.trim(),
      phone: '+91${phone.text}',
      line1: line1.text.trim(),
      landmark: landmark.text.trim(),
      pincode: pincode.text,
      location: pin,
      isDefault: isDefault.value,
    ),
  );

  Future<Response<Address>> _update() => shopApi.account.addressesIdPatch(
    id: draft.saved!.id,
    addressesIdPatchRequest: AddressesIdPatchRequest(
      label: label.text.trim(),
      name: name.text.trim(),
      phone: '+91${phone.text}',
      line1: line1.text.trim(),
      landmark: landmark.text.trim(),
      pincode: pincode.text,
      location: pin,
      isDefault: isDefault.value,
    ),
  );
}
