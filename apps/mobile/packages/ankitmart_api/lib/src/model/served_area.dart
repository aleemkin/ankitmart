//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:json_annotation/json_annotation.dart';

part 'served_area.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ServedArea {
  /// Returns a new [ServedArea] instance.
  ServedArea({required this.code, required this.area, required this.pin});

  @JsonKey(name: r'code', required: true, includeIfNull: false)
  final String code;

  @JsonKey(name: r'area', required: true, includeIfNull: false)
  final String area;

  @JsonKey(name: r'pin', required: true, includeIfNull: true)
  final LatLng? pin;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ServedArea &&
          other.code == code &&
          other.area == area &&
          other.pin == pin;

  @override
  int get hashCode =>
      code.hashCode + area.hashCode + (pin == null ? 0 : pin.hashCode);

  factory ServedArea.fromJson(Map<String, dynamic> json) =>
      _$ServedAreaFromJson(json);

  Map<String, dynamic> toJson() => _$ServedAreaToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
