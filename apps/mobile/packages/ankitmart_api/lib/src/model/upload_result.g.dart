// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'upload_result.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UploadResult _$UploadResultFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UploadResult', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'url']);
      final val = UploadResult(
        id: $checkedConvert('id', (v) => v as String),
        url: $checkedConvert('url', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$UploadResultToJson(UploadResult instance) =>
    <String, dynamic>{'id': instance.id, 'url': instance.url};
