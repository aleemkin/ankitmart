import 'package:intl/intl.dart';

final _whole = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 0);
final _exact = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 2);

/// Whole paise for display: 10000 → "₹100", 12350 → "₹123.50", 10000000 → "₹1,00,000".
String formatPaise(int paise) =>
    paise % 100 == 0 ? _whole.format(paise ~/ 100) : _exact.format(paise / 100);

/// The shop is in India: every date and time is shown in India time, whatever the phone's clock.
DateTime toIndia(DateTime time) => time.toUtc().add(const Duration(hours: 5, minutes: 30));

/// "19 Dec, 5:30 pm"
String formatDateTime(DateTime time) {
  final india = toIndia(time);
  return '${DateFormat('d MMM').format(india)}, ${formatTime(time)}';
}

/// "5:30 pm"
String formatTime(DateTime time) => DateFormat('h:mm a').format(toIndia(time)).toLowerCase();

/// "19 Dec 2026"
String formatDate(DateTime time) => DateFormat('d MMM y').format(toIndia(time));

/// A delivery date such as "2026-12-19" → "Sat, 19 Dec"
String formatDay(String date) => DateFormat('EEE, d MMM').format(DateTime.parse(date));

/// Whole percent saved against the MRP, or 0.
int discountPercent(int price, int mrp) => price < mrp ? (mrp - price) * 100 ~/ mrp : 0;

/// "+91 98765 43210"
String formatPhone(String phone) {
  final digits = phone.replaceFirst('+91', '');
  return digits.length == 10 ? '+91 ${digits.substring(0, 5)} ${digits.substring(5)}' : phone;
}

/// "12 Church Street, near the park – 400001"
String formatAddress({required String line1, String? landmark, required String pincode}) =>
    '$line1${landmark == null || landmark.isEmpty ? '' : ', $landmark'} – $pincode';

/// "1 order", "3 orders"
String plural(int count, String word) => '$count $word${count == 1 ? '' : 's'}';

/// "Delivery ₹20", or "Free delivery" when there's no fee.
String deliveryFeeText(int fee) => fee > 0 ? 'Delivery ${formatPaise(fee)}' : 'Free delivery';
