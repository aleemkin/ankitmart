// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'firebase_login_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FirebaseLoginBody _$FirebaseLoginBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FirebaseLoginBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['idToken', 'client']);
      final val = FirebaseLoginBody(
        idToken: $checkedConvert('idToken', (v) => v as String),
        client: $checkedConvert(
          'client',
          (v) => $enumDecode(
            _$ClientKindEnumMap,
            v,
            unknownValue: ClientKind.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$FirebaseLoginBodyToJson(FirebaseLoginBody instance) =>
    <String, dynamic>{
      'idToken': instance.idToken,
      'client': _$ClientKindEnumMap[instance.client]!,
    };

const _$ClientKindEnumMap = {
  ClientKind.web: 'web',
  ClientKind.app: 'app',
  ClientKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};
