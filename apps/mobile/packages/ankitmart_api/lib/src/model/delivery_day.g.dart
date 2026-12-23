// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'delivery_day.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeliveryDay _$DeliveryDayFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DeliveryDay', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['date', 'label', 'slots']);
      final val = DeliveryDay(
        date: $checkedConvert('date', (v) => v as String),
        label: $checkedConvert('label', (v) => v as String),
        slots: $checkedConvert(
          'slots',
          (v) => (v as List<dynamic>)
              .map(
                (e) =>
                    DeliveryDaySlotsInner.fromJson(e as Map<String, dynamic>),
              )
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$DeliveryDayToJson(DeliveryDay instance) =>
    <String, dynamic>{
      'date': instance.date,
      'label': instance.label,
      'slots': instance.slots.map((e) => e.toJson()).toList(),
    };
