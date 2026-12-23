// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_notification_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminNotificationList _$AdminNotificationListFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminNotificationList', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = AdminNotificationList(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => AdminNotification.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminNotificationListToJson(
  AdminNotificationList instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
