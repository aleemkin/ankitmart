// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'banner_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BannerInput _$BannerInputFromJson(Map<String, dynamic> json) =>
    $checkedCreate('BannerInput', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['imageId']);
      final val = BannerInput(
        imageId: $checkedConvert('imageId', (v) => v as String),
        sortOrder: $checkedConvert('sortOrder', (v) => (v as num?)?.toInt()),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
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

Map<String, dynamic> _$BannerInputToJson(BannerInput instance) =>
    <String, dynamic>{
      'imageId': instance.imageId,
      'sortOrder': ?instance.sortOrder,
      'isActive': ?instance.isActive,
      'startsAt': ?instance.startsAt?.toIso8601String(),
      'endsAt': ?instance.endsAt?.toIso8601String(),
    };
