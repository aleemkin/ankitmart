// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pincode.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Pincode _$PincodeFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Pincode', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['code', 'area', 'isActive', 'pin']);
      final val = Pincode(
        code: $checkedConvert('code', (v) => v as String),
        area: $checkedConvert('area', (v) => v as String),
        isActive: $checkedConvert('isActive', (v) => v as bool),
        pin: $checkedConvert(
          'pin',
          (v) => v == null ? null : LatLng.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PincodeToJson(Pincode instance) => <String, dynamic>{
  'code': instance.code,
  'area': instance.area,
  'isActive': instance.isActive,
  'pin': instance.pin?.toJson(),
};
