// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Product _$ProductFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Product', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'name',
          'slug',
          'description',
          'categoryId',
          'images',
          'variants',
        ],
      );
      final val = Product(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        slug: $checkedConvert('slug', (v) => v as String),
        description: $checkedConvert('description', (v) => v as String),
        categoryId: $checkedConvert('categoryId', (v) => v as String),
        images: $checkedConvert(
          'images',
          (v) => (v as List<dynamic>)
              .map((e) => ProductImage.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        variants: $checkedConvert(
          'variants',
          (v) => (v as List<dynamic>)
              .map((e) => Variant.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ProductToJson(Product instance) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'slug': instance.slug,
  'description': instance.description,
  'categoryId': instance.categoryId,
  'images': instance.images.map((e) => e.toJson()).toList(),
  'variants': instance.variants.map((e) => e.toJson()).toList(),
};
