// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'banner.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Banner _$BannerFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Banner', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['id', 'image', 'sortOrder', 'isActive'],
      );
      final val = Banner(
        id: $checkedConvert('id', (v) => v as String),
        image: $checkedConvert(
          'image',
          (v) =>
              v == null ? null : ImageRef.fromJson(v as Map<String, dynamic>),
        ),
        sortOrder: $checkedConvert('sortOrder', (v) => (v as num).toInt()),
        isActive: $checkedConvert('isActive', (v) => v as bool),
        startsAt: $checkedConvert(
          'startsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        endsAt: $checkedConvert(
          'endsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$BannerToJson(Banner instance) => <String, dynamic>{
  'id': instance.id,
  'image': instance.image?.toJson(),
  'sortOrder': instance.sortOrder,
  'isActive': instance.isActive,
  'startsAt': ?instance.startsAt?.toIso8601String(),
  'endsAt': ?instance.endsAt?.toIso8601String(),
};
