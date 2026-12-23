// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_location_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminLocationBody _$AdminLocationBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminLocationBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['lat', 'lng']);
      final val = AdminLocationBody(
        lat: $checkedConvert('lat', (v) => v as num),
        lng: $checkedConvert('lng', (v) => v as num),
        takeOver: $checkedConvert('takeOver', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$AdminLocationBodyToJson(AdminLocationBody instance) =>
    <String, dynamic>{
      'lat': instance.lat,
      'lng': instance.lng,
      'takeOver': ?instance.takeOver,
    };
