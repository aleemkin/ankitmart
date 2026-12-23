// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'refund.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Refund _$RefundFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Refund', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['status']);
      final val = Refund(
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(
            _$RefundStatusEnumMap,
            v,
            unknownValue: RefundStatus.unknownDefaultOpenApi,
          ),
        ),
        doneAt: $checkedConvert(
          'doneAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        note: $checkedConvert('note', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$RefundToJson(Refund instance) => <String, dynamic>{
  'status': _$RefundStatusEnumMap[instance.status]!,
  'doneAt': ?instance.doneAt?.toIso8601String(),
  'note': ?instance.note,
};

const _$RefundStatusEnumMap = {
  RefundStatus.pending: 'pending',
  RefundStatus.done: 'done',
  RefundStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
