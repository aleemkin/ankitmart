// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_product.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminProduct _$AdminProductFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminProduct', json, ($checkedConvert) {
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
      'pincodes',
      'isActive',
      'revision',
      'createdAt',
      'updatedAt',
    ],
  );
  final val = AdminProduct(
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
    pincodes: $checkedConvert(
      'pincodes',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
    isActive: $checkedConvert('isActive', (v) => v as bool),
    revision: $checkedConvert('revision', (v) => (v as num).toInt()),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminProductToJson(AdminProduct instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'slug': instance.slug,
      'description': instance.description,
      'categoryId': instance.categoryId,
      'images': instance.images.map((e) => e.toJson()).toList(),
      'variants': instance.variants.map((e) => e.toJson()).toList(),
      'pincodes': instance.pincodes,
      'isActive': instance.isActive,
      'revision': instance.revision,
      'createdAt': instance.createdAt.toIso8601String(),
      'updatedAt': instance.updatedAt.toIso8601String(),
    };
