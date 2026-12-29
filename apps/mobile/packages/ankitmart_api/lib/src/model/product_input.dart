//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/variant_input.dart';
import 'package:json_annotation/json_annotation.dart';

part 'product_input.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ProductInput {
  /// Returns a new [ProductInput] instance.
  ProductInput({
    required this.name,

    this.slug,

    this.description = '',

    required this.categoryId,

    this.imageIds = const [],

    required this.pincodes,

    this.isActive = true,

    required this.variants,

    this.revision,
  });

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(
    defaultValue: '',
    name: r'description',
    required: false,
    includeIfNull: false,
  )
  final String? description;

  @JsonKey(name: r'categoryId', required: true, includeIfNull: false)
  final String categoryId;

  @JsonKey(
    defaultValue: [],
    name: r'imageIds',
    required: false,
    includeIfNull: false,
  )
  final List<String>? imageIds;

  @JsonKey(name: r'pincodes', required: true, includeIfNull: false)
  final List<String> pincodes;

  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )
  final bool? isActive;

  @JsonKey(name: r'variants', required: true, includeIfNull: false)
  final List<VariantInput> variants;

  @JsonKey(name: r'revision', required: false, includeIfNull: false)
  final int? revision;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ProductInput &&
          other.name == name &&
          other.slug == slug &&
          other.description == description &&
          other.categoryId == categoryId &&
          other.imageIds == imageIds &&
          other.pincodes == pincodes &&
          other.isActive == isActive &&
          other.variants == variants &&
          other.revision == revision;

  @override
  int get hashCode =>
      name.hashCode +
      slug.hashCode +
      description.hashCode +
      categoryId.hashCode +
      imageIds.hashCode +
      pincodes.hashCode +
      isActive.hashCode +
      variants.hashCode +
      revision.hashCode;

  factory ProductInput.fromJson(Map<String, dynamic> json) =>
      _$ProductInputFromJson(json);

  Map<String, dynamic> toJson() => _$ProductInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
