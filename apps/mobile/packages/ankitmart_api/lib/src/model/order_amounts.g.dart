// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_amounts.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderAmounts _$OrderAmountsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OrderAmounts', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['subtotal', 'deliveryFee', 'expressFee', 'total'],
      );
      final val = OrderAmounts(
        subtotal: $checkedConvert('subtotal', (v) => (v as num).toInt()),
        deliveryFee: $checkedConvert('deliveryFee', (v) => (v as num).toInt()),
        expressFee: $checkedConvert('expressFee', (v) => (v as num).toInt()),
        total: $checkedConvert('total', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$OrderAmountsToJson(OrderAmounts instance) =>
    <String, dynamic>{
      'subtotal': instance.subtotal,
      'deliveryFee': instance.deliveryFee,
      'expressFee': instance.expressFee,
      'total': instance.total,
    };
