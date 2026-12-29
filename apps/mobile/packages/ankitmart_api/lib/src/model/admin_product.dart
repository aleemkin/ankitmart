//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/product_image.dart';
import 'package:ankitmart_api/src/model/variant.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_product.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminProduct {
  /// Returns a new [AdminProduct] instance.
  AdminProduct({
    required this.id,

    required this.name,

    required this.slug,

    required this.description,

    required this.categoryId,

    required this.images,

    required this.variants,

    required this.pincodes,

    required this.isActive,

    required this.revision,

    required this.createdAt,

    required this.updatedAt,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'slug', required: true, includeIfNull: false)
  final String slug;

  @JsonKey(name: r'description', required: true, includeIfNull: false)
  final String description;

  @JsonKey(name: r'categoryId', required: true, includeIfNull: false)
  final String categoryId;

  @JsonKey(name: r'images', required: true, includeIfNull: false)
  final List<ProductImage> images;

  @JsonKey(name: r'variants', required: true, includeIfNull: false)
  final List<Variant> variants;

  @JsonKey(name: r'pincodes', required: true, includeIfNull: false)
  final List<String> pincodes;

  @JsonKey(name: r'isActive', required: true, includeIfNull: false)
  final bool isActive;

  @JsonKey(name: r'revision', required: true, includeIfNull: false)
  final int revision;

  @JsonKey(name: r'createdAt', required: true, includeIfNull: false)
  final DateTime createdAt;

  @JsonKey(name: r'updatedAt', required: true, includeIfNull: false)
  final DateTime updatedAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminProduct &&
          other.id == id &&
          other.name == name &&
          other.slug == slug &&
          other.description == description &&
          other.categoryId == categoryId &&
          other.images == images &&
          other.variants == variants &&
          other.pincodes == pincodes &&
          other.isActive == isActive &&
          other.revision == revision &&
          other.createdAt == createdAt &&
          other.updatedAt == updatedAt;

  @override
  int get hashCode =>
      id.hashCode +
      name.hashCode +
      slug.hashCode +
      description.hashCode +
      categoryId.hashCode +
      images.hashCode +
      variants.hashCode +
      pincodes.hashCode +
      isActive.hashCode +
      revision.hashCode +
      createdAt.hashCode +
      updatedAt.hashCode;

  factory AdminProduct.fromJson(Map<String, dynamic> json) =>
      _$AdminProductFromJson(json);

  Map<String, dynamic> toJson() => _$AdminProductToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
