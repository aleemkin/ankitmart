// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_session.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminSession _$AdminSessionFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminSession', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['accessToken', 'expiresAt', 'admin']);
  final val = AdminSession(
    accessToken: $checkedConvert('accessToken', (v) => v as String),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    refreshToken: $checkedConvert('refreshToken', (v) => v as String?),
    admin: $checkedConvert(
      'admin',
      (v) => AdminSessionAdmin.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminSessionToJson(AdminSession instance) =>
    <String, dynamic>{
      'accessToken': instance.accessToken,
      'expiresAt': instance.expiresAt.toIso8601String(),
      'refreshToken': ?instance.refreshToken,
      'admin': instance.admin.toJson(),
    };
