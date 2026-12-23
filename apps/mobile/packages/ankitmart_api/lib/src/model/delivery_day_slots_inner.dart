//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'delivery_day_slots_inner.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeliveryDaySlotsInner {
  /// Returns a new [DeliveryDaySlotsInner] instance.
  DeliveryDaySlotsInner({required this.id, required this.label});

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'label', required: true, includeIfNull: false)
  final String label;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeliveryDaySlotsInner && other.id == id && other.label == label;

  @override
  int get hashCode => id.hashCode + label.hashCode;

  factory DeliveryDaySlotsInner.fromJson(Map<String, dynamic> json) =>
      _$DeliveryDaySlotsInnerFromJson(json);

  Map<String, dynamic> toJson() => _$DeliveryDaySlotsInnerToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
