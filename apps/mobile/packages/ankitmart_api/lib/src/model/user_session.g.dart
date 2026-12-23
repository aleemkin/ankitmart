// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'user_session.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UserSession _$UserSessionFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UserSession', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['accessToken', 'expiresAt', 'user', 'needsName'],
      );
      final val = UserSession(
        accessToken: $checkedConvert('accessToken', (v) => v as String),
        expiresAt: $checkedConvert(
          'expiresAt',
          (v) => DateTime.parse(v as String),
        ),
        refreshToken: $checkedConvert('refreshToken', (v) => v as String?),
        user: $checkedConvert(
          'user',
          (v) => Me.fromJson(v as Map<String, dynamic>),
        ),
        needsName: $checkedConvert('needsName', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$UserSessionToJson(UserSession instance) =>
    <String, dynamic>{
      'accessToken': instance.accessToken,
      'expiresAt': instance.expiresAt.toIso8601String(),
      'refreshToken': ?instance.refreshToken,
      'user': instance.user.toJson(),
      'needsName': instance.needsName,
    };
