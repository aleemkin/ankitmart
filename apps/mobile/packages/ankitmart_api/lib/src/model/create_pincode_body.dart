//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_pincode_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreatePincodeBody {
  /// Returns a new [CreatePincodeBody] instance.
  CreatePincodeBody({
    required this.code,

    required this.area,

    required this.addToAllProducts,
  });

  @JsonKey(name: r'code', required: true, includeIfNull: false)
  final String code;

  @JsonKey(name: r'area', required: true, includeIfNull: false)
  final String area;

  @JsonKey(name: r'addToAllProducts', required: true, includeIfNull: false)
  final bool addToAllProducts;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CreatePincodeBody &&
          other.code == code &&
          other.area == area &&
          other.addToAllProducts == addToAllProducts;

  @override
  int get hashCode => code.hashCode + area.hashCode + addToAllProducts.hashCode;

  factory CreatePincodeBody.fromJson(Map<String, dynamic> json) =>
      _$CreatePincodeBodyFromJson(json);

  Map<String, dynamic> toJson() => _$CreatePincodeBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
