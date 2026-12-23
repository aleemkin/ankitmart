//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'lat_lng.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LatLng {
  /// Returns a new [LatLng] instance.
  LatLng({required this.lat, required this.lng});

  // minimum: -90
  // maximum: 90
  @JsonKey(name: r'lat', required: true, includeIfNull: false)
  final num lat;

  // minimum: -180
  // maximum: 180
  @JsonKey(name: r'lng', required: true, includeIfNull: false)
  final num lng;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is LatLng && other.lat == lat && other.lng == lng;

  @override
  int get hashCode => lat.hashCode + lng.hashCode;

  factory LatLng.fromJson(Map<String, dynamic> json) => _$LatLngFromJson(json);

  Map<String, dynamic> toJson() => _$LatLngToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
