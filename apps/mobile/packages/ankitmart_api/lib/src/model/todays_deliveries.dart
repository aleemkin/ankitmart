//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/admin_order.dart';
import 'package:json_annotation/json_annotation.dart';

part 'todays_deliveries.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class TodaysDeliveries {
  /// Returns a new [TodaysDeliveries] instance.
  TodaysDeliveries({required this.items, required this.tomorrow});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<AdminOrder> items;

  @JsonKey(name: r'tomorrow', required: true, includeIfNull: false)
  final int tomorrow;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TodaysDeliveries &&
          other.items == items &&
          other.tomorrow == tomorrow;

  @override
  int get hashCode => items.hashCode + tomorrow.hashCode;

  factory TodaysDeliveries.fromJson(Map<String, dynamic> json) =>
      _$TodaysDeliveriesFromJson(json);

  Map<String, dynamic> toJson() => _$TodaysDeliveriesToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
