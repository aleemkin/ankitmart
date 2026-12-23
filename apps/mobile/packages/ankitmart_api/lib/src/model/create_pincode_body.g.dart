// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_pincode_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreatePincodeBody _$CreatePincodeBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreatePincodeBody', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['code', 'area', 'addToAllProducts'],
      );
      final val = CreatePincodeBody(
        code: $checkedConvert('code', (v) => v as String),
        area: $checkedConvert('area', (v) => v as String),
        addToAllProducts: $checkedConvert('addToAllProducts', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$CreatePincodeBodyToJson(CreatePincodeBody instance) =>
    <String, dynamic>{
      'code': instance.code,
      'area': instance.area,
      'addToAllProducts': instance.addToAllProducts,
    };
