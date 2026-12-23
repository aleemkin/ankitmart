// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'delivery_options.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeliveryOptions _$DeliveryOptionsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DeliveryOptions', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['days', 'express']);
      final val = DeliveryOptions(
        days: $checkedConvert(
          'days',
          (v) => (v as List<dynamic>)
              .map((e) => DeliveryDay.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        express: $checkedConvert(
          'express',
          (v) => DeliveryOptionsExpress.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$DeliveryOptionsToJson(DeliveryOptions instance) =>
    <String, dynamic>{
      'days': instance.days.map((e) => e.toJson()).toList(),
      'express': instance.express.toJson(),
    };
