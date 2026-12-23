// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'category.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Category _$CategoryFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Category', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'name',
          'slug',
          'image',
          'sortOrder',
          'isActive',
        ],
      );
      final val = Category(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        slug: $checkedConvert('slug', (v) => v as String),
        image: $checkedConvert(
          'image',
          (v) =>
              v == null ? null : ImageRef.fromJson(v as Map<String, dynamic>),
        ),
        sortOrder: $checkedConvert('sortOrder', (v) => (v as num).toInt()),
        isActive: $checkedConvert('isActive', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$CategoryToJson(Category instance) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'slug': instance.slug,
  'image': instance.image?.toJson(),
  'sortOrder': instance.sortOrder,
  'isActive': instance.isActive,
};
