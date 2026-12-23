// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'category_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CategoryInput _$CategoryInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CategoryInput', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['name']);
      final val = CategoryInput(
        name: $checkedConvert('name', (v) => v as String),
        slug: $checkedConvert('slug', (v) => v as String?),
        imageId: $checkedConvert('imageId', (v) => v as String?),
        sortOrder: $checkedConvert('sortOrder', (v) => (v as num?)?.toInt()),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
      );
      return val;
    });

Map<String, dynamic> _$CategoryInputToJson(CategoryInput instance) =>
    <String, dynamic>{
      'name': instance.name,
      'slug': ?instance.slug,
      'imageId': ?instance.imageId,
      'sortOrder': ?instance.sortOrder,
      'isActive': ?instance.isActive,
    };
