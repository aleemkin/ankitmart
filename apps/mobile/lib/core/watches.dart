import 'package:get/get.dart';

/// Stops a page's listeners when the page closes. GetX keeps listening for as long as the value
/// lives, so a closed page would go on loading whenever the cart, login or location changes.
mixin Watches on GetxController {
  final _workers = <Worker>[];

  /// Runs [onChange] each time [value] changes, until the page closes.
  void follow<T>(RxInterface<T> value, void Function(T value) onChange) =>
      watch(ever<T>(value, onChange));

  /// Stops any other worker, such as a debounce, when the page closes.
  void watch(Worker worker) => _workers.add(worker);

  @override
  void onClose() {
    for (final worker in _workers) {
      worker.dispose();
    }
    super.onClose();
  }
}
