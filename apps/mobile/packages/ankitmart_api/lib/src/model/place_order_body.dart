//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/payment_method.dart';
import 'package:ankitmart_api/src/model/cart_item_input.dart';
import 'package:ankitmart_api/src/model/delivery_choice.dart';
import 'package:json_annotation/json_annotation.dart';

part 'place_order_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PlaceOrderBody {
  /// Returns a new [PlaceOrderBody] instance.
  PlaceOrderBody({
    required this.idempotencyKey,

    required this.addressId,

    required this.items,

    required this.delivery,

    required this.paymentMethod,

    this.expectedTotal,
  });

  @JsonKey(name: r'idempotencyKey', required: true, includeIfNull: false)
  final String idempotencyKey;

  @JsonKey(name: r'addressId', required: true, includeIfNull: false)
  final String addressId;

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<CartItemInput> items;

  @JsonKey(name: r'delivery', required: true, includeIfNull: false)
  final DeliveryChoice delivery;

  @JsonKey(
    name: r'paymentMethod',
    required: true,
    includeIfNull: false,
    unknownEnumValue: PaymentMethod.unknownDefaultOpenApi,
  )
  final PaymentMethod paymentMethod;

  // minimum: 0
  @JsonKey(name: r'expectedTotal', required: false, includeIfNull: false)
  final int? expectedTotal;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PlaceOrderBody &&
          other.idempotencyKey == idempotencyKey &&
          other.addressId == addressId &&
          other.items == items &&
          other.delivery == delivery &&
          other.paymentMethod == paymentMethod &&
          other.expectedTotal == expectedTotal;

  @override
  int get hashCode =>
      idempotencyKey.hashCode +
      addressId.hashCode +
      items.hashCode +
      delivery.hashCode +
      paymentMethod.hashCode +
      expectedTotal.hashCode;

  factory PlaceOrderBody.fromJson(Map<String, dynamic> json) =>
      _$PlaceOrderBodyFromJson(json);

  Map<String, dynamic> toJson() => _$PlaceOrderBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
