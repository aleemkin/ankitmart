// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_delivery.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderDelivery _$OrderDeliveryFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OrderDelivery', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['type']);
      final val = OrderDelivery(
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$DeliveryTypeEnumMap,
            v,
            unknownValue: DeliveryType.unknownDefaultOpenApi,
          ),
        ),
        slot: $checkedConvert(
          'slot',
          (v) => v == null
              ? null
              : OrderDeliverySlot.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$OrderDeliveryToJson(OrderDelivery instance) =>
    <String, dynamic>{
      'type': _$DeliveryTypeEnumMap[instance.type]!,
      'slot': ?instance.slot?.toJson(),
    };

const _$DeliveryTypeEnumMap = {
  DeliveryType.slot: 'slot',
  DeliveryType.express: 'express',
  DeliveryType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
