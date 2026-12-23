import 'package:ankitmart_api/ankitmart_api.dart';

String orderStatusLabel(OrderStatus status) => switch (status) {
  OrderStatus.placed => 'Placed',
  OrderStatus.confirmed => 'Confirmed',
  OrderStatus.packed => 'Packed',
  OrderStatus.outForDelivery => 'Out for delivery',
  OrderStatus.delivered => 'Delivered',
  OrderStatus.cancelled => 'Cancelled',
  OrderStatus.unknownDefaultOpenApi => 'In progress',
};

String paymentMethodLabel(PaymentMethod method) =>
    method == PaymentMethod.upi ? 'UPI' : 'Pay on delivery';

String collectedViaLabel(CollectedVia via) => via == CollectedVia.cash ? 'Cash' : 'UPI at the door';

/// "Not paid yet", or "Paid on delivery (Cash)" once the money was collected.
String paymentStatusText(OrderStatus status, OrderPayment payment) {
  if (payment.refund?.status == RefundStatus.done) return 'Refunded';
  if (status == OrderStatus.cancelled && payment.status == PaymentStatus.pending) {
    return 'Nothing to pay';
  }
  final text = switch (payment.status) {
    PaymentStatus.pending => 'Not paid yet',
    PaymentStatus.submitted => 'Payment being checked',
    PaymentStatus.verified => 'Paid',
    PaymentStatus.rejected => 'Payment not found',
    PaymentStatus.collected => 'Paid on delivery',
    PaymentStatus.unknownDefaultOpenApi => 'Payment',
  };
  final via = payment.collectedVia;
  return via == null ? text : '$text (${collectedViaLabel(via)})';
}

/// The steps every order goes through, for the timeline.
const orderSteps = [
  OrderStatus.placed,
  OrderStatus.confirmed,
  OrderStatus.packed,
  OrderStatus.outForDelivery,
  OrderStatus.delivered,
];
