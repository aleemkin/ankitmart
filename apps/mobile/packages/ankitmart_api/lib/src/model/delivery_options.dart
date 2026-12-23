//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/delivery_options_express.dart';
import 'package:ankitmart_api/src/model/delivery_day.dart';
import 'package:json_annotation/json_annotation.dart';

part 'delivery_options.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeliveryOptions {
  /// Returns a new [DeliveryOptions] instance.
  DeliveryOptions({required this.days, required this.express});

  @JsonKey(name: r'days', required: true, includeIfNull: false)
  final List<DeliveryDay> days;

  @JsonKey(name: r'express', required: true, includeIfNull: false)
  final DeliveryOptionsExpress express;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeliveryOptions &&
          other.days == days &&
          other.express == express;

  @override
  int get hashCode => days.hashCode + express.hashCode;

  factory DeliveryOptions.fromJson(Map<String, dynamic> json) =>
      _$DeliveryOptionsFromJson(json);

  Map<String, dynamic> toJson() => _$DeliveryOptionsToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
