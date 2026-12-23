// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'refund_done_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RefundDoneBody _$RefundDoneBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RefundDoneBody', json, ($checkedConvert) {
      final val = RefundDoneBody(
        note: $checkedConvert('note', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$RefundDoneBodyToJson(RefundDoneBody instance) =>
    <String, dynamic>{'note': ?instance.note};
