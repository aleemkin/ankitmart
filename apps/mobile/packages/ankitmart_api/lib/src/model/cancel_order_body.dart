//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cancel_order_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CancelOrderBody {
  /// Returns a new [CancelOrderBody] instance.
  CancelOrderBody({this.reason});

  @JsonKey(name: r'reason', required: false, includeIfNull: false)
  final String? reason;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CancelOrderBody && other.reason == reason;

  @override
  int get hashCode => reason.hashCode;

  factory CancelOrderBody.fromJson(Map<String, dynamic> json) =>
      _$CancelOrderBodyFromJson(json);

  Map<String, dynamic> toJson() => _$CancelOrderBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
