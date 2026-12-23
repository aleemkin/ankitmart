// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'delivery_day_slots_inner.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeliveryDaySlotsInner _$DeliveryDaySlotsInnerFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DeliveryDaySlotsInner', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'label']);
  final val = DeliveryDaySlotsInner(
    id: $checkedConvert('id', (v) => v as String),
    label: $checkedConvert('label', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$DeliveryDaySlotsInnerToJson(
  DeliveryDaySlotsInner instance,
) => <String, dynamic>{'id': instance.id, 'label': instance.label};
