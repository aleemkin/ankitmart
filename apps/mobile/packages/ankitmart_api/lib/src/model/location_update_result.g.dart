// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'location_update_result.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LocationUpdateResult _$LocationUpdateResultFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LocationUpdateResult', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['keepSharing']);
  final val = LocationUpdateResult(
    keepSharing: $checkedConvert('keepSharing', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$LocationUpdateResultToJson(
  LocationUpdateResult instance,
) => <String, dynamic>{'keepSharing': instance.keepSharing};
