//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'delivery_options_express.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeliveryOptionsExpress {
  /// Returns a new [DeliveryOptionsExpress] instance.
  DeliveryOptionsExpress({required this.enabled, required this.fee});

  @JsonKey(name: r'enabled', required: true, includeIfNull: false)
  final bool enabled;

  // minimum: 0
  @JsonKey(name: r'fee', required: true, includeIfNull: false)
  final int fee;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeliveryOptionsExpress &&
          other.enabled == enabled &&
          other.fee == fee;

  @override
  int get hashCode => enabled.hashCode + fee.hashCode;

  factory DeliveryOptionsExpress.fromJson(Map<String, dynamic> json) =>
      _$DeliveryOptionsExpressFromJson(json);

  Map<String, dynamic> toJson() => _$DeliveryOptionsExpressToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
