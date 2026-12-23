// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'stock_result.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StockResult _$StockResultFromJson(Map<String, dynamic> json) =>
    $checkedCreate('StockResult', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['stock']);
      final val = StockResult(
        stock: $checkedConvert('stock', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$StockResultToJson(StockResult instance) =>
    <String, dynamic>{'stock': instance.stock};
