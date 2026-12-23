import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Small things kept on the phone as JSON: the cart, the delivery location, the chosen theme.
class Store {
  const Store(this._prefs);
  final SharedPreferences _prefs;

  /// The saved value, or null when there's none or it can't be read any more.
  T? read<T>(String key, T? Function(Object json) parse) {
    try {
      final text = _prefs.getString(key);
      return text == null ? null : parse(jsonDecode(text) as Object);
    } catch (_) {
      return null;
    }
  }

  Future<void> write(String key, Object? value) =>
      value == null ? _prefs.remove(key) : _prefs.setString(key, jsonEncode(value));
}
