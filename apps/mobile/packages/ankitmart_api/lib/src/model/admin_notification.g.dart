// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_notification.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminNotification _$AdminNotificationFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminNotification', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'type',
          'orderId',
          'orderNo',
          'message',
          'createdAt',
        ],
      );
      final val = AdminNotification(
        id: $checkedConvert('id', (v) => v as String),
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$AdminNotificationTypeEnumMap,
            v,
            unknownValue: AdminNotificationType.unknownDefaultOpenApi,
          ),
        ),
        orderId: $checkedConvert('orderId', (v) => v as String),
        orderNo: $checkedConvert('orderNo', (v) => v as String),
        message: $checkedConvert('message', (v) => v as String),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$AdminNotificationToJson(AdminNotification instance) =>
    <String, dynamic>{
      'id': instance.id,
      'type': _$AdminNotificationTypeEnumMap[instance.type]!,
      'orderId': instance.orderId,
      'orderNo': instance.orderNo,
      'message': instance.message,
      'createdAt': instance.createdAt.toIso8601String(),
    };

const _$AdminNotificationTypeEnumMap = {
  AdminNotificationType.newOrder: 'new_order',
  AdminNotificationType.utrSubmitted: 'utr_submitted',
  AdminNotificationType.customerCancelled: 'customer_cancelled',
  AdminNotificationType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
