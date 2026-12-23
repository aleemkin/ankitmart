// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_me_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateMeBody _$UpdateMeBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateMeBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['name']);
      final val = UpdateMeBody(
        name: $checkedConvert('name', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$UpdateMeBodyToJson(UpdateMeBody instance) =>
    <String, dynamic>{'name': instance.name};
