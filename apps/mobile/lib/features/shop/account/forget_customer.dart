import 'dart:async';

import 'package:get/get.dart';

import '../../../core/state/delivery_location.dart';
import '../../../core/state/shop.dart';
import '../../../core/state/store.dart';
import '../checkout/order_sender.dart';

/// The customer who logged in last, to tell whether the next one is somebody else.
const _key = 'customer';

/// Forgets what this phone keeps about the customer besides their login: recent searches, the
/// choices at checkout, the order without an answer and the address they chose. The cart and the
/// area stay. For logging out and deleting the account, not for a login that ended by itself: the
/// same customer needs these after logging in again.
void forgetCustomer() {
  OrderSender.to.forget();
  DeliveryLocation.to.forgetAddress();
  Shop.to.refusedUtrs.clear();
  final store = Get.find<Store>();
  unawaited(store.write('recent_searches', null)); // ProductSearchController
  unawaited(store.write(_key, null));
}

/// The id of the customer who logged in last; null if that isn't known.
String? get lastCustomer => Get.find<Store>().read(_key, (json) => json as String);

/// After a login. Whatever was kept for somebody else goes, if their login ended by itself.
void rememberCustomer(String id) {
  final last = lastCustomer;
  if (last != null && last != id) forgetCustomer();
  unawaited(Get.find<Store>().write(_key, id));
}
