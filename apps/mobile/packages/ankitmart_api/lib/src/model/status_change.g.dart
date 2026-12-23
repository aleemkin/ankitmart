// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'status_change.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StatusChange _$StatusChangeFromJson(Map<String, dynamic> json) =>
    $checkedCreate('StatusChange', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['status', 'at', 'by']);
      final val = StatusChange(
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(
            _$OrderStatusEnumMap,
            v,
            unknownValue: OrderStatus.unknownDefaultOpenApi,
          ),
        ),
        at: $checkedConvert('at', (v) => DateTime.parse(v as String)),
        by: $checkedConvert(
          'by',
          (v) => $enumDecode(
            _$StatusChangeByEnumEnumMap,
            v,
            unknownValue: StatusChangeByEnum.unknownDefaultOpenApi,
          ),
        ),
        note: $checkedConvert('note', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$StatusChangeToJson(StatusChange instance) =>
    <String, dynamic>{
      'status': _$OrderStatusEnumMap[instance.status]!,
      'at': instance.at.toIso8601String(),
      'by': _$StatusChangeByEnumEnumMap[instance.by]!,
      'note': ?instance.note,
    };

const _$OrderStatusEnumMap = {
  OrderStatus.placed: 'placed',
  OrderStatus.confirmed: 'confirmed',
  OrderStatus.packed: 'packed',
  OrderStatus.outForDelivery: 'out_for_delivery',
  OrderStatus.delivered: 'delivered',
  OrderStatus.cancelled: 'cancelled',
  OrderStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$StatusChangeByEnumEnumMap = {
  StatusChangeByEnum.customer: 'customer',
  StatusChangeByEnum.admin: 'admin',
  StatusChangeByEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
