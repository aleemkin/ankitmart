// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'slot_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SlotInput _$SlotInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SlotInput', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['label', 'startTime']);
      final val = SlotInput(
        label: $checkedConvert('label', (v) => v as String),
        startTime: $checkedConvert('startTime', (v) => v as String),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
      );
      return val;
    });

Map<String, dynamic> _$SlotInputToJson(SlotInput instance) => <String, dynamic>{
  'label': instance.label,
  'startTime': instance.startTime,
  'isActive': ?instance.isActive,
};
