//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'variant_input.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VariantInput {
  /// Returns a new [VariantInput] instance.
  VariantInput({
    this.id,

    required this.label,

    required this.mrp,

    required this.price,

    this.isActive = true,

    this.stock,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final String? id;

  @JsonKey(name: r'label', required: true, includeIfNull: false)
  final String label;

  // minimum: 1
  // maximum: 10000000
  @JsonKey(name: r'mrp', required: true, includeIfNull: false)
  final int mrp;

  // minimum: 1
  // maximum: 10000000
  @JsonKey(name: r'price', required: true, includeIfNull: false)
  final int price;

  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )
  final bool? isActive;

  // minimum: 0
  // maximum: 10000
  @JsonKey(name: r'stock', required: false, includeIfNull: false)
  final int? stock;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VariantInput &&
          other.id == id &&
          other.label == label &&
          other.mrp == mrp &&
          other.price == price &&
          other.isActive == isActive &&
          other.stock == stock;

  @override
  int get hashCode =>
      id.hashCode +
      label.hashCode +
      mrp.hashCode +
      price.hashCode +
      isActive.hashCode +
      stock.hashCode;

  factory VariantInput.fromJson(Map<String, dynamic> json) =>
      _$VariantInputFromJson(json);

  Map<String, dynamic> toJson() => _$VariantInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
