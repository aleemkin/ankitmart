// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancel_order_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancelOrderBody _$CancelOrderBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CancelOrderBody', json, ($checkedConvert) {
      final val = CancelOrderBody(
        reason: $checkedConvert('reason', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CancelOrderBodyToJson(CancelOrderBody instance) =>
    <String, dynamic>{'reason': ?instance.reason};
