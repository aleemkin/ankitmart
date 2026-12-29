// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_order_customer.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOrderCustomer _$AdminOrderCustomerFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminOrderCustomer', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['id', 'name', 'phone', 'isBlocked'],
      );
      final val = AdminOrderCustomer(
        id: $checkedConvert('id', (v) => v as String?),
        name: $checkedConvert('name', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
        isBlocked: $checkedConvert('isBlocked', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$AdminOrderCustomerToJson(AdminOrderCustomer instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'phone': instance.phone,
      'isBlocked': instance.isBlocked,
    };
