// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'image_ref.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ImageRef _$ImageRefFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ImageRef', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'url']);
      final val = ImageRef(
        id: $checkedConvert('id', (v) => v as String),
        url: $checkedConvert('url', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$ImageRefToJson(ImageRef instance) => <String, dynamic>{
  'id': instance.id,
  'url': instance.url,
};
