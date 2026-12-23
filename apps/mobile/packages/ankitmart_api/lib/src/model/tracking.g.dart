// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'tracking.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Tracking _$TrackingFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Tracking', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['sharing', 'location', 'updatedAt', 'destination'],
      );
      final val = Tracking(
        sharing: $checkedConvert('sharing', (v) => v as bool),
        location: $checkedConvert(
          'location',
          (v) => v == null ? null : LatLng.fromJson(v as Map<String, dynamic>),
        ),
        updatedAt: $checkedConvert(
          'updatedAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        destination: $checkedConvert(
          'destination',
          (v) => v == null ? null : LatLng.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$TrackingToJson(Tracking instance) => <String, dynamic>{
  'sharing': instance.sharing,
  'location': instance.location?.toJson(),
  'updatedAt': instance.updatedAt?.toIso8601String(),
  'destination': instance.destination?.toJson(),
};
