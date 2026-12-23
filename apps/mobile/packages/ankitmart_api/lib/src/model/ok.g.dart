// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ok.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Ok _$OkFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Ok', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['ok']);
      final val = Ok(ok: $checkedConvert('ok', (v) => v as bool));
      return val;
    });

Map<String, dynamic> _$OkToJson(Ok instance) => <String, dynamic>{
  'ok': instance.ok,
};
