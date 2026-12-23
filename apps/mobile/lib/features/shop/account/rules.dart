/// What the API accepts in the forms, checked here first so mistakes show without a request.
/// Each returns the message to show, or null when the value is fine.
abstract final class Rules {
  static final _mobile = RegExp(r'^[6-9]\d{9}$');
  static final _pincode = RegExp(r'^[1-9]\d{5}$');

  static bool isMobile(String digits) => _mobile.hasMatch(digits);
  static bool isPincode(String text) => _pincode.hasMatch(text);

  static String? name(String text) {
    final length = text.trim().length;
    if (length < 2) return 'Enter at least 2 letters';
    return length > 60 ? 'Use at most 60 letters' : null;
  }

  static String? mobile(String digits) =>
      isMobile(digits) ? null : 'Enter a valid Indian mobile number';

  static String? pincode(String text) => isPincode(text) ? null : 'Enter a valid 6-digit pincode';

  static String? line1(String text) => text.trim().length < 5 ? 'Enter the full address' : null;

  static String? label(String text) => text.trim().isEmpty ? 'Give this address a name' : null;
}

/// The 10 digits of a typed, pasted or autofilled number, which may bring +91, 91, 0 or spaces.
String mobileDigits(String text) {
  final digits = text
      .replaceFirst(RegExp(r'^\s*\+91'), '')
      .replaceAll(RegExp(r'\D'), '')
      .replaceFirst(RegExp(r'^(?:0|91)(?=\d{10}$)'), '');
  return digits.length > 10 ? digits.substring(0, 10) : digits;
}
