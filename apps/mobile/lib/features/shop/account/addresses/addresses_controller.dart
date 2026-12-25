import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

import '../../../../core/api/api.dart';
import '../../../../core/api/resource.dart';

/// The customer's saved addresses, the default one first. They follow the login: loaded for the
/// customer who is logged in, and forgotten after a logout.
class AddressesController extends GetxController {
  final list = Resource<AddressList>(() => call(shopApi.account.addressesGet));
  late final Workers _workers;

  static bool get _loggedIn => shopApi.session.loggedIn.value;

  @override
  void onInit() {
    super.onInit();
    _workers = Workers([
      ever(shopApi.session.loggedIn, (loggedIn) => loggedIn ? list.load() : list.reset()),
      ever(AppResume.to.count, (_) => _loggedIn ? list.load() : null),
    ]);
    if (_loggedIn) list.load();
  }

  @override
  void onClose() {
    _workers.dispose();
    super.onClose();
  }

  Future<void> makeDefault(Address address) async {
    await call(
      () => shopApi.account.addressesIdPatch(
        id: address.id,
        addressesIdPatchRequest: AddressesIdPatchRequest(isDefault: true),
      ),
    );
    await list.load();
  }

  Future<void> delete(Address address) async {
    await call(() => shopApi.account.addressesIdDelete(id: address.id));
    await list.load();
  }
}
