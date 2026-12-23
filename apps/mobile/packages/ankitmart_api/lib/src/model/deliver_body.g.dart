// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'deliver_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeliverBody _$DeliverBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DeliverBody', json, ($checkedConvert) {
      final val = DeliverBody(
        collectedVia: $checkedConvert(
          'collectedVia',
          (v) => $enumDecodeNullable(
            _$CollectedViaEnumMap,
            v,
            unknownValue: CollectedVia.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$DeliverBodyToJson(DeliverBody instance) =>
    <String, dynamic>{
      'collectedVia': ?_$CollectedViaEnumMap[instance.collectedVia],
    };

const _$CollectedViaEnumMap = {
  CollectedVia.cash: 'cash',
  CollectedVia.upi: 'upi',
  CollectedVia.unknownDefaultOpenApi: 'unknown_default_open_api',
};
