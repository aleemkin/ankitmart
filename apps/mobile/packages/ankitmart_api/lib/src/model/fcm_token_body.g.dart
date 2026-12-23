// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'fcm_token_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FcmTokenBody _$FcmTokenBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FcmTokenBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['token']);
      final val = FcmTokenBody(
        token: $checkedConvert('token', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$FcmTokenBodyToJson(FcmTokenBody instance) =>
    <String, dynamic>{'token': instance.token};
