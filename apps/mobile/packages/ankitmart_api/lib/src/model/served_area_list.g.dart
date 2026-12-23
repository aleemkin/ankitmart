// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'served_area_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ServedAreaList _$ServedAreaListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ServedAreaList', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items']);
      final val = ServedAreaList(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => ServedArea.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ServedAreaListToJson(ServedAreaList instance) =>
    <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
