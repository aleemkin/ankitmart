// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'field_issue.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FieldIssue _$FieldIssueFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FieldIssue', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['path', 'message']);
      final val = FieldIssue(
        path: $checkedConvert('path', (v) => v as String),
        message: $checkedConvert('message', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$FieldIssueToJson(FieldIssue instance) =>
    <String, dynamic>{'path': instance.path, 'message': instance.message};
