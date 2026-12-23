// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'variant.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Variant _$VariantFromJson(Map<String, dynamic> json) => $checkedCreate(
  'Variant',
  json,
  ($checkedConvert) {
    $checkKeys(
      json,
      requiredKeys: const ['id', 'label', 'mrp', 'price', 'stock', 'isActive'],
    );
    final val = Variant(
      id: $checkedConvert('id', (v) => v as String),
      label: $checkedConvert('label', (v) => v as String),
      mrp: $checkedConvert('mrp', (v) => (v as num).toInt()),
      price: $checkedConvert('price', (v) => (v as num).toInt()),
      stock: $checkedConvert('stock', (v) => (v as num).toInt()),
      isActive: $checkedConvert('isActive', (v) => v as bool),
    );
    return val;
  },
);

Map<String, dynamic> _$VariantToJson(Variant instance) => <String, dynamic>{
  'id': instance.id,
  'label': instance.label,
  'mrp': instance.mrp,
  'price': instance.price,
  'stock': instance.stock,
  'isActive': instance.isActive,
};
