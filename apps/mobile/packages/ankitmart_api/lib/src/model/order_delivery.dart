//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/order_delivery_slot.dart';
import 'package:ankitmart_api/src/model/delivery_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_delivery.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderDelivery {
  /// Returns a new [OrderDelivery] instance.
  OrderDelivery({required this.type, this.slot});

  @JsonKey(
    name: r'type',
    required: true,
    includeIfNull: false,
    unknownEnumValue: DeliveryType.unknownDefaultOpenApi,
  )
  final DeliveryType type;

  @JsonKey(name: r'slot', required: false, includeIfNull: false)
  final OrderDeliverySlot? slot;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderDelivery && other.type == type && other.slot == slot;

  @override
  int get hashCode => type.hashCode + slot.hashCode;

  factory OrderDelivery.fromJson(Map<String, dynamic> json) =>
      _$OrderDeliveryFromJson(json);

  Map<String, dynamic> toJson() => _$OrderDeliveryToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
