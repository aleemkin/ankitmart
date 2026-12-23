// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_payment.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderPayment _$OrderPaymentFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OrderPayment', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['method', 'status']);
      final val = OrderPayment(
        method: $checkedConvert(
          'method',
          (v) => $enumDecode(
            _$PaymentMethodEnumMap,
            v,
            unknownValue: PaymentMethod.unknownDefaultOpenApi,
          ),
        ),
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(
            _$PaymentStatusEnumMap,
            v,
            unknownValue: PaymentStatus.unknownDefaultOpenApi,
          ),
        ),
        utr: $checkedConvert('utr', (v) => v as String?),
        collectedVia: $checkedConvert(
          'collectedVia',
          (v) => $enumDecodeNullable(
            _$CollectedViaEnumMap,
            v,
            unknownValue: CollectedVia.unknownDefaultOpenApi,
          ),
        ),
        refund: $checkedConvert(
          'refund',
          (v) => v == null ? null : Refund.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$OrderPaymentToJson(OrderPayment instance) =>
    <String, dynamic>{
      'method': _$PaymentMethodEnumMap[instance.method]!,
      'status': _$PaymentStatusEnumMap[instance.status]!,
      'utr': ?instance.utr,
      'collectedVia': ?_$CollectedViaEnumMap[instance.collectedVia],
      'refund': ?instance.refund?.toJson(),
    };

const _$PaymentMethodEnumMap = {
  PaymentMethod.cod: 'cod',
  PaymentMethod.upi: 'upi',
  PaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentStatusEnumMap = {
  PaymentStatus.pending: 'pending',
  PaymentStatus.submitted: 'submitted',
  PaymentStatus.verified: 'verified',
  PaymentStatus.rejected: 'rejected',
  PaymentStatus.collected: 'collected',
  PaymentStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CollectedViaEnumMap = {
  CollectedVia.cash: 'cash',
  CollectedVia.upi: 'upi',
  CollectedVia.unknownDefaultOpenApi: 'unknown_default_open_api',
};
