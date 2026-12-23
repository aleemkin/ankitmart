// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'variant_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VariantInput _$VariantInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('VariantInput', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['label', 'mrp', 'price']);
      final val = VariantInput(
        id: $checkedConvert('id', (v) => v as String?),
        label: $checkedConvert('label', (v) => v as String),
        mrp: $checkedConvert('mrp', (v) => (v as num).toInt()),
        price: $checkedConvert('price', (v) => (v as num).toInt()),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
        stock: $checkedConvert('stock', (v) => (v as num?)?.toInt()),
      );
      return val;
    });

Map<String, dynamic> _$VariantInputToJson(VariantInput instance) =>
    <String, dynamic>{
      'id': ?instance.id,
      'label': instance.label,
      'mrp': instance.mrp,
      'price': instance.price,
      'isActive': ?instance.isActive,
      'stock': ?instance.stock,
    };
