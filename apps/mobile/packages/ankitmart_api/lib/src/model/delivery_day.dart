//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/delivery_day_slots_inner.dart';
import 'package:json_annotation/json_annotation.dart';

part 'delivery_day.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeliveryDay {
  /// Returns a new [DeliveryDay] instance.
  DeliveryDay({required this.date, required this.label, required this.slots});

  @JsonKey(name: r'date', required: true, includeIfNull: false)
  final String date;

  @JsonKey(name: r'label', required: true, includeIfNull: false)
  final String label;

  @JsonKey(name: r'slots', required: true, includeIfNull: false)
  final List<DeliveryDaySlotsInner> slots;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeliveryDay &&
          other.date == date &&
          other.label == label &&
          other.slots == slots;

  @override
  int get hashCode => date.hashCode + label.hashCode + slots.hashCode;

  factory DeliveryDay.fromJson(Map<String, dynamic> json) =>
      _$DeliveryDayFromJson(json);

  Map<String, dynamic> toJson() => _$DeliveryDayToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
