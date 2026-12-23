// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_login_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminLoginBody _$AdminLoginBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminLoginBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['username', 'password', 'client']);
      final val = AdminLoginBody(
        username: $checkedConvert('username', (v) => v as String),
        password: $checkedConvert('password', (v) => v as String),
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

Map<String, dynamic> _$AdminLoginBodyToJson(AdminLoginBody instance) =>
    <String, dynamic>{
      'username': instance.username,
      'password': instance.password,
      'client': _$ClientKindEnumMap[instance.client]!,
    };

const _$ClientKindEnumMap = {
  ClientKind.web: 'web',
  ClientKind.app: 'app',
  ClientKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};
