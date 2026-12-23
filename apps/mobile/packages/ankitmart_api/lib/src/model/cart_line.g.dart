// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_line.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CartLine _$CartLineFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CartLine', json, ($checkedConvert) {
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
          'stock',
          'problem',
        ],
      );
      final val = CartLine(
        productId: $checkedConvert('productId', (v) => v as String),
        variantId: $checkedConvert('variantId', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        variantLabel: $checkedConvert('variantLabel', (v) => v as String),
        image: $checkedConvert('image', (v) => v as String?),
        price: $checkedConvert('price', (v) => (v as num).toInt()),
        mrp: $checkedConvert('mrp', (v) => (v as num).toInt()),
        qty: $checkedConvert('qty', (v) => (v as num).toInt()),
        stock: $checkedConvert('stock', (v) => (v as num).toInt()),
        problem: $checkedConvert(
          'problem',
          (v) => $enumDecodeNullable(
            _$CartLineProblemEnumMap,
            v,
            unknownValue: CartLineProblem.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CartLineToJson(CartLine instance) => <String, dynamic>{
  'productId': instance.productId,
  'variantId': instance.variantId,
  'name': instance.name,
  'variantLabel': instance.variantLabel,
  'image': instance.image,
  'price': instance.price,
  'mrp': instance.mrp,
  'qty': instance.qty,
  'stock': instance.stock,
  'problem': _$CartLineProblemEnumMap[instance.problem],
};

const _$CartLineProblemEnumMap = {
  CartLineProblem.unavailable: 'unavailable',
  CartLineProblem.notInPincode: 'not_in_pincode',
  CartLineProblem.outOfStock: 'out_of_stock',
  CartLineProblem.notEnoughStock: 'not_enough_stock',
  CartLineProblem.unknownDefaultOpenApi: 'unknown_default_open_api',
};
