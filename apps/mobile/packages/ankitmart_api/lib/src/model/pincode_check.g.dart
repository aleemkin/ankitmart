// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pincode_check.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PincodeCheck _$PincodeCheckFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PincodeCheck', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['code', 'serviceable']);
      final val = PincodeCheck(
        code: $checkedConvert('code', (v) => v as String),
        serviceable: $checkedConvert('serviceable', (v) => v as bool),
        area: $checkedConvert('area', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$PincodeCheckToJson(PincodeCheck instance) =>
    <String, dynamic>{
      'code': instance.code,
      'serviceable': instance.serviceable,
      'area': ?instance.area,
    };
