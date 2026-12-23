//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_location_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminLocationBody {
  /// Returns a new [AdminLocationBody] instance.
  AdminLocationBody({required this.lat, required this.lng, this.takeOver});

  // minimum: -90
  // maximum: 90
  @JsonKey(name: r'lat', required: true, includeIfNull: false)
  final num lat;

  // minimum: -180
  // maximum: 180
  @JsonKey(name: r'lng', required: true, includeIfNull: false)
  final num lng;

  @JsonKey(name: r'takeOver', required: false, includeIfNull: false)
  final bool? takeOver;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminLocationBody &&
          other.lat == lat &&
          other.lng == lng &&
          other.takeOver == takeOver;

  @override
  int get hashCode => lat.hashCode + lng.hashCode + takeOver.hashCode;

  factory AdminLocationBody.fromJson(Map<String, dynamic> json) =>
      _$AdminLocationBodyFromJson(json);

  Map<String, dynamic> toJson() => _$AdminLocationBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
