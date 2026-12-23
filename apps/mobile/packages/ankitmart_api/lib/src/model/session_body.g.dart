// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'session_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SessionBody _$SessionBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SessionBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['client']);
      final val = SessionBody(
        client: $checkedConvert(
          'client',
          (v) => $enumDecode(
            _$ClientKindEnumMap,
            v,
            unknownValue: ClientKind.unknownDefaultOpenApi,
          ),
        ),
        refreshToken: $checkedConvert('refreshToken', (v) => v as String?),
        fcmToken: $checkedConvert('fcmToken', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$SessionBodyToJson(SessionBody instance) =>
    <String, dynamic>{
      'client': _$ClientKindEnumMap[instance.client]!,
      'refreshToken': ?instance.refreshToken,
      'fcmToken': ?instance.fcmToken,
    };

const _$ClientKindEnumMap = {
  ClientKind.web: 'web',
  ClientKind.app: 'app',
  ClientKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};
