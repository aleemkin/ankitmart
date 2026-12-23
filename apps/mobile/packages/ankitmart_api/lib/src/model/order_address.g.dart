// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_address.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderAddress _$OrderAddressFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OrderAddress', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['name', 'phone', 'line1', 'pincode', 'location'],
      );
      final val = OrderAddress(
        name: $checkedConvert('name', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
        line1: $checkedConvert('line1', (v) => v as String),
        landmark: $checkedConvert('landmark', (v) => v as String?),
        pincode: $checkedConvert('pincode', (v) => v as String),
        location: $checkedConvert(
          'location',
          (v) => v == null ? null : LatLng.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$OrderAddressToJson(OrderAddress instance) =>
    <String, dynamic>{
      'name': instance.name,
      'phone': instance.phone,
      'line1': instance.line1,
      'landmark': ?instance.landmark,
      'pincode': instance.pincode,
      'location': instance.location?.toJson(),
    };
