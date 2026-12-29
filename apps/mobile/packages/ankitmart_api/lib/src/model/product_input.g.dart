// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProductInput _$ProductInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ProductInput', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['name', 'categoryId', 'pincodes', 'variants'],
      );
      final val = ProductInput(
        name: $checkedConvert('name', (v) => v as String),
        slug: $checkedConvert('slug', (v) => v as String?),
        description: $checkedConvert('description', (v) => v as String? ?? ''),
        categoryId: $checkedConvert('categoryId', (v) => v as String),
        imageIds: $checkedConvert(
          'imageIds',
          (v) => (v as List<dynamic>?)?.map((e) => e as String).toList() ?? [],
        ),
        pincodes: $checkedConvert(
          'pincodes',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
        variants: $checkedConvert(
          'variants',
          (v) => (v as List<dynamic>)
              .map((e) => VariantInput.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        revision: $checkedConvert('revision', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$ProductInputToJson(ProductInput instance) =>
    <String, dynamic>{
      'name': instance.name,
      'slug': ?instance.slug,
      'description': ?instance.description,
      'categoryId': instance.categoryId,
      'imageIds': ?instance.imageIds,
      'pincodes': instance.pincodes,
      'isActive': ?instance.isActive,
      'variants': instance.variants.map((e) => e.toJson()).toList(),
      'revision': ?instance.revision,
    };
