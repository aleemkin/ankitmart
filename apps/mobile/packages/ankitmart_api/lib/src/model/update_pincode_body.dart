//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_pincode_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdatePincodeBody {
  /// Returns a new [UpdatePincodeBody] instance.
  UpdatePincodeBody({this.area, this.isActive, this.pin});

  @JsonKey(name: r'area', required: false, includeIfNull: false)
  final String? area;

  @JsonKey(name: r'isActive', required: false, includeIfNull: false)
  final bool? isActive;

  @JsonKey(name: r'pin', required: false, includeIfNull: false)
  final LatLng? pin;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UpdatePincodeBody &&
          other.area == area &&
          other.isActive == isActive &&
          other.pin == pin;

  @override
  int get hashCode =>
      area.hashCode + isActive.hashCode + (pin == null ? 0 : pin.hashCode);

  factory UpdatePincodeBody.fromJson(Map<String, dynamic> json) =>
      _$UpdatePincodeBodyFromJson(json);

  Map<String, dynamic> toJson() => _$UpdatePincodeBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
