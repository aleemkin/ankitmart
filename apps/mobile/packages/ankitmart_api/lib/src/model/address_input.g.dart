// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'address_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AddressInput _$AddressInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AddressInput', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'label',
          'name',
          'phone',
          'line1',
          'pincode',
          'location',
        ],
      );
      final val = AddressInput(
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
        isDefault: $checkedConvert('isDefault', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$AddressInputToJson(AddressInput instance) =>
    <String, dynamic>{
      'label': instance.label,
      'name': instance.name,
      'phone': instance.phone,
      'line1': instance.line1,
      'landmark': ?instance.landmark,
      'pincode': instance.pincode,
      'location': instance.location.toJson(),
      'isDefault': ?instance.isDefault,
    };
