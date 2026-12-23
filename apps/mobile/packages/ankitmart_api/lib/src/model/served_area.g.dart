// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'served_area.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ServedArea _$ServedAreaFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ServedArea', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['code', 'area', 'pin']);
      final val = ServedArea(
        code: $checkedConvert('code', (v) => v as String),
        area: $checkedConvert('area', (v) => v as String),
        pin: $checkedConvert(
          'pin',
          (v) => v == null ? null : LatLng.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ServedAreaToJson(ServedArea instance) =>
    <String, dynamic>{
      'code': instance.code,
      'area': instance.area,
      'pin': instance.pin?.toJson(),
    };
