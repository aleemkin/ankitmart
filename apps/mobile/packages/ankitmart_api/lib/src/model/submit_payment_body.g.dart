// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'submit_payment_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SubmitPaymentBody _$SubmitPaymentBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SubmitPaymentBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['utr']);
      final val = SubmitPaymentBody(
        utr: $checkedConvert('utr', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$SubmitPaymentBodyToJson(SubmitPaymentBody instance) =>
    <String, dynamic>{'utr': instance.utr};
