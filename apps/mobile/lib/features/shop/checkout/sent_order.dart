import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:get/get.dart';

/// What the customer orders. The idempotency key is added when it's sent.
typedef NewOrder = ({
  Address address,
  List<CartItemInput> items,
  DeliveryChoice delivery,
  PaymentMethod payment,
  int total,
});

/// What the customer picked at checkout. Null is what they haven't picked.
class Picks {
  const Picks({this.addressId, this.area, this.delivery, this.payment});

  factory Picks.fromJson(Map<String, dynamic> json) => Picks(
    addressId: json['addressId'] as String?,
    area: json['area'] as String?,
    delivery: json['delivery'] == null
        ? null
        : DeliveryChoice.fromJson(json['delivery'] as Map<String, dynamic>),
    payment: PaymentMethod.values.firstWhereOrNull((method) => method.value == json['payment']),
  );

  final String? addressId;

  /// The pincode they shopped in when they picked the address. Choosing another area counts instead.
  final String? area;
  final DeliveryChoice? delivery;
  final PaymentMethod? payment;

  /// These, and from [other] what isn't picked here.
  Picks or(Picks? other) => Picks(
    addressId: addressId ?? other?.addressId,
    area: addressId == null ? other?.area : area,
    delivery: delivery ?? other?.delivery,
    payment: payment ?? other?.payment,
  );

  Map<String, dynamic> toJson() => {
    'addressId': ?addressId,
    'area': ?area,
    'delivery': ?delivery?.toJson(),
    'payment': ?payment?.value,
  };
}

/// The last order sent that has no clear answer yet, so it may exist.
class UnansweredOrder {
  const UnansweredOrder({
    required this.key,
    required this.userId,
    required this.sentAt,
    this.picks = const Picks(),
  });

  factory UnansweredOrder.fromJson(Map<String, dynamic> json) => UnansweredOrder(
    key: json['key'] as String,
    userId: json['userId'] as String,
    sentAt: DateTime.fromMillisecondsSinceEpoch(json['sentAt'] as int),
    // Not there when an older version of the app kept it.
    picks: Picks.fromJson(json['picks'] as Map<String, dynamic>? ?? const {}),
  );

  /// Its idempotency key.
  final String key;
  final String userId;
  final DateTime sentAt;

  /// What it was sent with, so that the next try doesn't go somewhere else.
  final Picks picks;

  Map<String, dynamic> toJson() => {
    'key': key,
    'userId': userId,
    'sentAt': sentAt.millisecondsSinceEpoch,
    'picks': picks.toJson(),
  };
}

/// Whether [order] is the one just [sent], and not an earlier one with other choices.
bool isWhatWasSent(Order order, NewOrder sent) {
  final OrderAddress(:name, :phone, :line1, :landmark, :pincode) = order.address;
  final to = sent.address;
  return order.payment.method == sent.payment &&
      order.delivery.type == sent.delivery.type &&
      order.delivery.slot?.date == sent.delivery.date &&
      order.delivery.slot?.label == sent.delivery.slotLabel &&
      name == to.name &&
      phone == to.phone &&
      line1 == to.line1 &&
      (landmark ?? '') == (to.landmark ?? '') &&
      pincode == to.pincode &&
      order.items.length == sent.items.length &&
      sent.items.every(
        (s) => order.items.any((item) => item.variantId == s.variantId && item.qty == s.qty),
      );
}

/// For a customer who changed something and sent the order again, when the first one had gone
/// through after all.
String earlierOrderText(Order order) => [
  "Your earlier order went through, so we didn't place another one.",
  'It goes to ${order.address.line1}, to be paid '
      '${order.payment.method == PaymentMethod.upi ? 'by UPI' : 'on delivery'}.',
  if (order.canCancel) 'To change it, cancel it and order again.',
].join(' ');
