// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_quote_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CartQuoteBody _$CartQuoteBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CartQuoteBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['pincode', 'items']);
      final val = CartQuoteBody(
        pincode: $checkedConvert('pincode', (v) => v as String),
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => CartItemInput.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        deliveryType: $checkedConvert(
          'deliveryType',
          (v) => $enumDecodeNullable(
            _$DeliveryTypeEnumMap,
            v,
            unknownValue: DeliveryType.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CartQuoteBodyToJson(CartQuoteBody instance) =>
    <String, dynamic>{
      'pincode': instance.pincode,
      'items': instance.items.map((e) => e.toJson()).toList(),
      'deliveryType': ?_$DeliveryTypeEnumMap[instance.deliveryType],
    };

const _$DeliveryTypeEnumMap = {
  DeliveryType.slot: 'slot',
  DeliveryType.express: 'express',
  DeliveryType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
