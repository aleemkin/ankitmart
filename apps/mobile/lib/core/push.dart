import 'package:get/get.dart';

/// Push notifications. STUB: owned by the admin/push work.
class Push extends GetxService {
  static Push get to => Get.find();

  /// This install's push token, or null while there is none (no Firebase, or not allowed).
  String? token;

  /// Sends the push token to the account(s) logged in on this phone. Never throws.
  Future<void> register() async {}
}
