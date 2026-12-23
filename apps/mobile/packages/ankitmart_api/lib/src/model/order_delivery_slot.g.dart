// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_delivery_slot.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderDeliverySlot _$OrderDeliverySlotFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OrderDeliverySlot', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['date', 'label', 'startTime']);
      final val = OrderDeliverySlot(
        date: $checkedConvert('date', (v) => v as String),
        label: $checkedConvert('label', (v) => v as String),
        startTime: $checkedConvert('startTime', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$OrderDeliverySlotToJson(OrderDeliverySlot instance) =>
    <String, dynamic>{
      'date': instance.date,
      'label': instance.label,
      'startTime': instance.startTime,
    };
