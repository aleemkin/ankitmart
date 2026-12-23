// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'account_deletion_status.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AccountDeletionStatus _$AccountDeletionStatusFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AccountDeletionStatus', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['allowed']);
  final val = AccountDeletionStatus(
    allowed: $checkedConvert('allowed', (v) => v as bool),
    reason: $checkedConvert('reason', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AccountDeletionStatusToJson(
  AccountDeletionStatus instance,
) => <String, dynamic>{'allowed': instance.allowed, 'reason': ?instance.reason};
