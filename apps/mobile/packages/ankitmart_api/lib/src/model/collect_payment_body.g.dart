// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'collect_payment_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CollectPaymentBody _$CollectPaymentBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CollectPaymentBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['collectedVia']);
      final val = CollectPaymentBody(
        collectedVia: $checkedConvert(
          'collectedVia',
          (v) => $enumDecode(
            _$CollectedViaEnumMap,
            v,
            unknownValue: CollectedVia.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CollectPaymentBodyToJson(CollectPaymentBody instance) =>
    <String, dynamic>{
      'collectedVia': _$CollectedViaEnumMap[instance.collectedVia]!,
    };

const _$CollectedViaEnumMap = {
  CollectedVia.cash: 'cash',
  CollectedVia.upi: 'upi',
  CollectedVia.unknownDefaultOpenApi: 'unknown_default_open_api',
};
