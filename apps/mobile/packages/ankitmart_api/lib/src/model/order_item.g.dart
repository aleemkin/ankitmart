// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_item.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderItem _$OrderItemFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OrderItem', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'productId',
          'variantId',
          'name',
          'variantLabel',
          'image',
          'price',
          'mrp',
          'qty',
        ],
      );
      final val = OrderItem(
        productId: $checkedConvert('productId', (v) => v as String),
        variantId: $checkedConvert('variantId', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        variantLabel: $checkedConvert('variantLabel', (v) => v as String),
        image: $checkedConvert('image', (v) => v as String?),
        price: $checkedConvert('price', (v) => (v as num).toInt()),
        mrp: $checkedConvert('mrp', (v) => (v as num).toInt()),
        qty: $checkedConvert('qty', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$OrderItemToJson(OrderItem instance) => <String, dynamic>{
  'productId': instance.productId,
  'variantId': instance.variantId,
  'name': instance.name,
  'variantLabel': instance.variantLabel,
  'image': instance.image,
  'price': instance.price,
  'mrp': instance.mrp,
  'qty': instance.qty,
};
