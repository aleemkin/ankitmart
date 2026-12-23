//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'variant.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Variant {
  /// Returns a new [Variant] instance.
  Variant({
    required this.id,

    required this.label,

    required this.mrp,

    required this.price,

    required this.stock,

    required this.isActive,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'label', required: true, includeIfNull: false)
  final String label;

  // minimum: 0
  @JsonKey(name: r'mrp', required: true, includeIfNull: false)
  final int mrp;

  // minimum: 0
  @JsonKey(name: r'price', required: true, includeIfNull: false)
  final int price;

  // minimum: 0
  @JsonKey(name: r'stock', required: true, includeIfNull: false)
  final int stock;

  @JsonKey(name: r'isActive', required: true, includeIfNull: false)
  final bool isActive;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Variant &&
          other.id == id &&
          other.label == label &&
          other.mrp == mrp &&
          other.price == price &&
          other.stock == stock &&
          other.isActive == isActive;

  @override
  int get hashCode =>
      id.hashCode +
      label.hashCode +
      mrp.hashCode +
      price.hashCode +
      stock.hashCode +
      isActive.hashCode;

  factory Variant.fromJson(Map<String, dynamic> json) =>
      _$VariantFromJson(json);

  Map<String, dynamic> toJson() => _$VariantToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
