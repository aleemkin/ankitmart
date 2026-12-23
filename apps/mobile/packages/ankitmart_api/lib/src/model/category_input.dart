//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'category_input.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CategoryInput {
  /// Returns a new [CategoryInput] instance.
  CategoryInput({
    required this.name,

    this.slug,

    this.imageId,

    this.sortOrder,

    this.isActive = true,
  });

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'imageId', required: false, includeIfNull: false)
  final String? imageId;

  // minimum: 0
  @JsonKey(name: r'sortOrder', required: false, includeIfNull: false)
  final int? sortOrder;

  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )
  final bool? isActive;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CategoryInput &&
          other.name == name &&
          other.slug == slug &&
          other.imageId == imageId &&
          other.sortOrder == sortOrder &&
          other.isActive == isActive;

  @override
  int get hashCode =>
      name.hashCode +
      slug.hashCode +
      (imageId == null ? 0 : imageId.hashCode) +
      sortOrder.hashCode +
      isActive.hashCode;

  factory CategoryInput.fromJson(Map<String, dynamic> json) =>
      _$CategoryInputFromJson(json);

  Map<String, dynamic> toJson() => _$CategoryInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
