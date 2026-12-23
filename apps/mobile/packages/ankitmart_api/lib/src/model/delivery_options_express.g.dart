// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'delivery_options_express.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeliveryOptionsExpress _$DeliveryOptionsExpressFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DeliveryOptionsExpress', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['enabled', 'fee']);
  final val = DeliveryOptionsExpress(
    enabled: $checkedConvert('enabled', (v) => v as bool),
    fee: $checkedConvert('fee', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$DeliveryOptionsExpressToJson(
  DeliveryOptionsExpress instance,
) => <String, dynamic>{'enabled': instance.enabled, 'fee': instance.fee};
