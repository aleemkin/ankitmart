//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'pincode_check.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PincodeCheck {
  /// Returns a new [PincodeCheck] instance.
  PincodeCheck({required this.code, required this.serviceable, this.area});

  @JsonKey(name: r'code', required: true, includeIfNull: false)
  final String code;

  @JsonKey(name: r'serviceable', required: true, includeIfNull: false)
  final bool serviceable;

  @JsonKey(name: r'area', required: false, includeIfNull: false)
  final String? area;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PincodeCheck &&
          other.code == code &&
          other.serviceable == serviceable &&
          other.area == area;

  @override
  int get hashCode => code.hashCode + serviceable.hashCode + area.hashCode;

  factory PincodeCheck.fromJson(Map<String, dynamic> json) =>
      _$PincodeCheckFromJson(json);

  Map<String, dynamic> toJson() => _$PincodeCheckToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
