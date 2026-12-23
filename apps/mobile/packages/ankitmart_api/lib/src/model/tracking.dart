//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:json_annotation/json_annotation.dart';

part 'tracking.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Tracking {
  /// Returns a new [Tracking] instance.
  Tracking({
    required this.sharing,

    required this.location,

    required this.updatedAt,

    required this.destination,
  });

  @JsonKey(name: r'sharing', required: true, includeIfNull: false)
  final bool sharing;

  @JsonKey(name: r'location', required: true, includeIfNull: true)
  final LatLng? location;

  @JsonKey(name: r'updatedAt', required: true, includeIfNull: true)
  final DateTime? updatedAt;

  @JsonKey(name: r'destination', required: true, includeIfNull: true)
  final LatLng? destination;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Tracking &&
          other.sharing == sharing &&
          other.location == location &&
          other.updatedAt == updatedAt &&
          other.destination == destination;

  @override
  int get hashCode =>
      sharing.hashCode +
      (location == null ? 0 : location.hashCode) +
      (updatedAt == null ? 0 : updatedAt.hashCode) +
      (destination == null ? 0 : destination.hashCode);

  factory Tracking.fromJson(Map<String, dynamic> json) =>
      _$TrackingFromJson(json);

  Map<String, dynamic> toJson() => _$TrackingToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
