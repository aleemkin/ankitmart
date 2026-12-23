// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_status_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminStatusBody _$AdminStatusBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminStatusBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['status']);
      final val = AdminStatusBody(
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(
            _$AdminStatusBodyStatusEnumEnumMap,
            v,
            unknownValue: AdminStatusBodyStatusEnum.unknownDefaultOpenApi,
          ),
        ),
        reason: $checkedConvert('reason', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$AdminStatusBodyToJson(AdminStatusBody instance) =>
    <String, dynamic>{
      'status': _$AdminStatusBodyStatusEnumEnumMap[instance.status]!,
      'reason': ?instance.reason,
    };

const _$AdminStatusBodyStatusEnumEnumMap = {
  AdminStatusBodyStatusEnum.confirmed: 'confirmed',
  AdminStatusBodyStatusEnum.packed: 'packed',
  AdminStatusBodyStatusEnum.outForDelivery: 'out_for_delivery',
  AdminStatusBodyStatusEnum.cancelled: 'cancelled',
  AdminStatusBodyStatusEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
