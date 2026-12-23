// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'slot_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SlotList _$SlotListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SlotList', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items']);
      final val = SlotList(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => Slot.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$SlotListToJson(SlotList instance) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
};
