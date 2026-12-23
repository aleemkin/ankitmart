// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_item_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CartItemInput _$CartItemInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CartItemInput', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['productId', 'variantId', 'qty']);
      final val = CartItemInput(
        productId: $checkedConvert('productId', (v) => v as String),
        variantId: $checkedConvert('variantId', (v) => v as String),
        qty: $checkedConvert('qty', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$CartItemInputToJson(CartItemInput instance) =>
    <String, dynamic>{
      'productId': instance.productId,
      'variantId': instance.variantId,
      'qty': instance.qty,
    };
