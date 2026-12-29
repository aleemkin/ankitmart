// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'stock_adjust_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StockAdjustBody _$StockAdjustBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('StockAdjustBody', json, ($checkedConvert) {
      final val = StockAdjustBody(
        change: $checkedConvert('change', (v) => (v as num?)?.toInt()),
        setToZero: $checkedConvert('setToZero', (v) => v as bool?),
        expectedStock: $checkedConvert(
          'expectedStock',
          (v) => (v as num?)?.toInt(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$StockAdjustBodyToJson(StockAdjustBody instance) =>
    <String, dynamic>{
      'change': ?instance.change,
      'setToZero': ?instance.setToZero,
      'expectedStock': ?instance.expectedStock,
    };
