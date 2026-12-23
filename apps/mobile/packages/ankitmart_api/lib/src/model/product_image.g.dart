// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_image.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProductImage _$ProductImageFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ProductImage', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'sm', 'lg']);
      final val = ProductImage(
        id: $checkedConvert('id', (v) => v as String),
        sm: $checkedConvert('sm', (v) => v as String),
        lg: $checkedConvert('lg', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$ProductImageToJson(ProductImage instance) =>
    <String, dynamic>{'id': instance.id, 'sm': instance.sm, 'lg': instance.lg};
