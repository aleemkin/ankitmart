// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'todays_deliveries.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TodaysDeliveries _$TodaysDeliveriesFromJson(Map<String, dynamic> json) =>
    $checkedCreate('TodaysDeliveries', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items', 'tomorrow']);
      final val = TodaysDeliveries(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => AdminOrder.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        tomorrow: $checkedConvert('tomorrow', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$TodaysDeliveriesToJson(TodaysDeliveries instance) =>
    <String, dynamic>{
      'items': instance.items.map((e) => e.toJson()).toList(),
      'tomorrow': instance.tomorrow,
    };
