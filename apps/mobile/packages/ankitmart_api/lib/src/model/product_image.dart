//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'product_image.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ProductImage {
  /// Returns a new [ProductImage] instance.
  ProductImage({required this.id, required this.sm, required this.lg});

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'sm', required: true, includeIfNull: false)
  final String sm;

  @JsonKey(name: r'lg', required: true, includeIfNull: false)
  final String lg;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ProductImage &&
          other.id == id &&
          other.sm == sm &&
          other.lg == lg;

  @override
  int get hashCode => id.hashCode + sm.hashCode + lg.hashCode;

  factory ProductImage.fromJson(Map<String, dynamic> json) =>
      _$ProductImageFromJson(json);

  Map<String, dynamic> toJson() => _$ProductImageToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
