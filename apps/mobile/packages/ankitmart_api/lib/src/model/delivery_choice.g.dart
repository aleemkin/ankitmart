// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'delivery_choice.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeliveryChoice _$DeliveryChoiceFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DeliveryChoice', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['type']);
      final val = DeliveryChoice(
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$DeliveryTypeEnumMap,
            v,
            unknownValue: DeliveryType.unknownDefaultOpenApi,
          ),
        ),
        slotId: $checkedConvert('slotId', (v) => v as String?),
        date: $checkedConvert('date', (v) => v as String?),
        slotLabel: $checkedConvert('slotLabel', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$DeliveryChoiceToJson(DeliveryChoice instance) =>
    <String, dynamic>{
      'type': _$DeliveryTypeEnumMap[instance.type]!,
      'slotId': ?instance.slotId,
      'date': ?instance.date,
      'slotLabel': ?instance.slotLabel,
    };

const _$DeliveryTypeEnumMap = {
  DeliveryType.slot: 'slot',
  DeliveryType.express: 'express',
  DeliveryType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
