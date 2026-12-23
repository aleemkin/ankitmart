// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_pincode_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdatePincodeBody _$UpdatePincodeBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdatePincodeBody', json, ($checkedConvert) {
      final val = UpdatePincodeBody(
        area: $checkedConvert('area', (v) => v as String?),
        isActive: $checkedConvert('isActive', (v) => v as bool?),
        pin: $checkedConvert(
          'pin',
          (v) => v == null ? null : LatLng.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$UpdatePincodeBodyToJson(UpdatePincodeBody instance) =>
    <String, dynamic>{
      'area': ?instance.area,
      'isActive': ?instance.isActive,
      'pin': ?instance.pin?.toJson(),
    };
