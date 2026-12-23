//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'order_delivery_slot.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderDeliverySlot {
  /// Returns a new [OrderDeliverySlot] instance.
  OrderDeliverySlot({
    required this.date,

    required this.label,

    required this.startTime,
  });

  @JsonKey(name: r'date', required: true, includeIfNull: false)
  final String date;

  @JsonKey(name: r'label', required: true, includeIfNull: false)
  final String label;

  @JsonKey(name: r'startTime', required: true, includeIfNull: false)
  final String startTime;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderDeliverySlot &&
          other.date == date &&
          other.label == label &&
          other.startTime == startTime;

  @override
  int get hashCode => date.hashCode + label.hashCode + startTime.hashCode;

  factory OrderDeliverySlot.fromJson(Map<String, dynamic> json) =>
      _$OrderDeliverySlotFromJson(json);

  Map<String, dynamic> toJson() => _$OrderDeliverySlotToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
