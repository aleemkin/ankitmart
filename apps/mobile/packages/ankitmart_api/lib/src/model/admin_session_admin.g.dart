// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_session_admin.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminSessionAdmin _$AdminSessionAdminFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminSessionAdmin', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'username']);
      final val = AdminSessionAdmin(
        id: $checkedConvert('id', (v) => v as String),
        username: $checkedConvert('username', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$AdminSessionAdminToJson(AdminSessionAdmin instance) =>
    <String, dynamic>{'id': instance.id, 'username': instance.username};
