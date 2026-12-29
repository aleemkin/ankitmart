import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:intl/intl.dart';

import '../../../core/text/format.dart';
import '../../../core/text/labels.dart';

const _open = {
  OrderStatus.placed,
  OrderStatus.confirmed,
  OrderStatus.packed,
  OrderStatus.outForDelivery,
};

/// Still to be delivered.
bool isOpen(OrderStatus status) => _open.contains(status);

/// Today in India, as the API writes dates: "2026-12-19".
String indiaToday() => _indiaDate(DateTime.now());

/// "2026-12-19" → "2026-12-20"
String dayAfter(String date) {
  final day = DateTime.parse(date);
  return DateFormat('yyyy-MM-dd').format(DateTime(day.year, day.month, day.day + 1));
}

String _indiaDate(DateTime time) => DateFormat('yyyy-MM-dd').format(toIndia(time));

/// Whether the money for an order still has to come from the customer at the door.
bool toCollect(AdminOrder order) =>
    order.payment.status == PaymentStatus.pending || order.payment.status == PaymentStatus.rejected;

/// What these orders cost together, in paise.
int totalOf(Iterable<AdminOrder> orders) =>
    orders.fold(0, (sum, order) => sum + order.amounts.total);

/// A UTR the admin still has to check. Money that was sent back has nothing left to check.
bool toCheck(AdminOrder order) =>
    order.payment.status == PaymentStatus.submitted &&
    order.payment.refund?.status != RefundStatus.done;

enum PayTone { ok, todo, bad }

/// The order's payment in a few words: what's done, or what the admin should do next.
({String text, PayTone tone}) paymentSummary(AdminOrder order) {
  final payment = order.payment;
  final total = formatPaise(order.amounts.total);
  final utr = payment.utr ?? '';
  if (payment.refund?.status == RefundStatus.done) return (text: 'Refunded', tone: PayTone.ok);
  if (payment.refund != null) {
    // Nobody knows yet whether the money ever came.
    final submitted = payment.status == PaymentStatus.submitted;
    return (
      text: submitted ? 'Check UTR $utr, then refund $total' : 'Refund $total',
      tone: PayTone.todo,
    );
  }
  if (order.status == OrderStatus.cancelled) return (text: 'Nothing to collect', tone: PayTone.ok);
  return switch (payment.status) {
    PaymentStatus.submitted => (text: 'UTR to check: $utr ($total)', tone: PayTone.todo),
    // Nobody can be asked for the money any more.
    PaymentStatus.rejected when order.customer.id == null => (
      text: 'UPI not found ($total)',
      tone: PayTone.bad,
    ),
    PaymentStatus.rejected => (text: 'UPI not found. Collect $total', tone: PayTone.bad),
    PaymentStatus.pending when payment.method == PaymentMethod.upi => (
      text: 'No UTR sent yet ($total)',
      tone: PayTone.bad,
    ),
    PaymentStatus.pending => (text: 'Collect $total', tone: PayTone.todo),
    PaymentStatus.verified => (text: 'Paid by UPI ($total)', tone: PayTone.ok),
    PaymentStatus.collected => (text: paymentStatusText(order.status, payment), tone: PayTone.ok),
    PaymentStatus.unknownDefaultOpenApi => (
      text: 'Check the payment on the website ($total)',
      tone: PayTone.todo,
    ),
  };
}

bool isExpress(AdminOrder order) => order.delivery.type == DeliveryType.express;

/// The day the order is due. An Express order is due on the day it was placed.
String _dueDate(AdminOrder order) => order.delivery.slot?.date ?? _indiaDate(order.createdAt);

bool isDueToday(AdminOrder order) => _dueDate(order) == indiaToday();

bool isOverdue(AdminOrder order) =>
    isOpen(order.status) && _dueDate(order).compareTo(indiaToday()) < 0;

/// When it's due: "Express, today", "Today, 5–7 PM", or "Overdue: Fri, 18 Dec, 5–7 PM".
String dueText(AdminOrder order) {
  final date = _dueDate(order);
  final today = isDueToday(order);
  final slot = order.delivery.slot;
  final overdue = isOverdue(order) ? 'Overdue: ' : '';
  if (slot == null) return '${overdue}Express, ${today ? 'today' : formatDay(date)}';
  return '$overdue${today ? 'Today' : formatDay(date)}, ${slot.label}';
}

/// Delivered yesterday or before, in India time.
bool wasDeliveredEarlier(AdminOrder order) => order.statusHistory.any(
  (step) => step.status == OrderStatus.delivered && _indiaDate(step.at) != indiaToday(),
);

/// How many things to pack: 3 packs of rice count as 3, as in the customer's cart.
int unitCount(AdminOrder order) => order.items.fold(0, (sum, item) => sum + item.qty);

/// "450 m away", "2.3 km away"
String distanceText(double metres) => metres < 950
    ? '${(metres / 50).ceil() * 50} m away'
    : '${(metres / 1000).toStringAsFixed(metres < 10000 ? 1 : 0)} km away';

/// What to do about the money of an open order that isn't paid yet.
String? collectHint(AdminOrder order) {
  if (!isOpen(order.status)) return null;
  final total = formatPaise(order.amounts.total);
  final payment = order.payment;
  if (payment.status == PaymentStatus.pending && payment.method == PaymentMethod.upi) {
    if (order.customer.isBlocked) {
      return "This customer is blocked, so they can't send a UTR. Call them to ask if they have "
          'paid. If not, collect $total when you deliver, or cancel the order.';
    }
    return "The customer hasn't sent a UTR yet. If they don't, collect $total when you deliver, "
        'or cancel the order.';
  }
  return null; // the payment's few words say it already
}

/// The shop never has the customer's UPI ID, so this is how to find where a refund goes.
const refundTo =
    'Find the payment by its UTR in your bank or UPI app to see who paid, or call the customer '
    'for their UPI ID.';

/// The same once nobody is left to call.
const refundToDeleted =
    'This customer deleted their account. Find the payment by its UTR in your bank or UPI app, and '
    'send the money back to whoever paid.';

/// How the customer learns of a change, and a space after it. Only the app gets push messages; on
/// the website they have to open the order, which a blocked customer can't. Empty once the account
/// is deleted.
String customerSees(AdminOrder order, String what) {
  final customer = order.customer;
  if (customer.id == null) return '';
  if (customer.isBlocked) return "This customer is blocked, so they can't see their order. ";
  return 'The customer sees on their order that $what, but only the app sends them a message. ';
}

/// Under what the admin types about an order: it isn't removed with the customer's account.
const staysWithOrder = "Stays with the order. Don't write the customer's name or phone number.";
