//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'location_update_result.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LocationUpdateResult {
  /// Returns a new [LocationUpdateResult] instance.
  LocationUpdateResult({required this.keepSharing});

  @JsonKey(name: r'keepSharing', required: true, includeIfNull: false)
  final bool keepSharing;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is LocationUpdateResult && other.keepSharing == keepSharing;

  @override
  int get hashCode => keepSharing.hashCode;

  factory LocationUpdateResult.fromJson(Map<String, dynamic> json) =>
      _$LocationUpdateResultFromJson(json);

  Map<String, dynamic> toJson() => _$LocationUpdateResultToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
