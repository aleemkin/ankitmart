//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:json_annotation/json_annotation.dart';

part 'pincode.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Pincode {
  /// Returns a new [Pincode] instance.
  Pincode({
    required this.code,

    required this.area,

    required this.isActive,

    required this.pin,
  });

  @JsonKey(name: r'code', required: true, includeIfNull: false)
  final String code;

  @JsonKey(name: r'area', required: true, includeIfNull: false)
  final String area;

  @JsonKey(name: r'isActive', required: true, includeIfNull: false)
  final bool isActive;

  @JsonKey(name: r'pin', required: true, includeIfNull: true)
  final LatLng? pin;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Pincode &&
          other.code == code &&
          other.area == area &&
          other.isActive == isActive &&
          other.pin == pin;

  @override
  int get hashCode =>
      code.hashCode +
      area.hashCode +
      isActive.hashCode +
      (pin == null ? 0 : pin.hashCode);

  factory Pincode.fromJson(Map<String, dynamic> json) =>
      _$PincodeFromJson(json);

  Map<String, dynamic> toJson() => _$PincodeToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
