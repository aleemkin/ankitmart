// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'address.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Address _$AddressFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Address', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'label',
          'name',
          'phone',
          'line1',
          'pincode',
          'location',
          'isDefault',
        ],
      );
      final val = Address(
        id: $checkedConvert('id', (v) => v as String),
        label: $checkedConvert('label', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
        line1: $checkedConvert('line1', (v) => v as String),
        landmark: $checkedConvert('landmark', (v) => v as String?),
        pincode: $checkedConvert('pincode', (v) => v as String),
        location: $checkedConvert(
          'location',
          (v) => LatLng.fromJson(v as Map<String, dynamic>),
        ),
        isDefault: $checkedConvert('isDefault', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$AddressToJson(Address instance) => <String, dynamic>{
  'id': instance.id,
  'label': instance.label,
  'name': instance.name,
  'phone': instance.phone,
  'line1': instance.line1,
  'landmark': ?instance.landmark,
  'pincode': instance.pincode,
  'location': instance.location.toJson(),
  'isDefault': instance.isDefault,
};
