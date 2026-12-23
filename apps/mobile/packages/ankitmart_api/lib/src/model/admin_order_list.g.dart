// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_order_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOrderList _$AdminOrderListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminOrderList', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items']);
      final val = AdminOrderList(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => AdminOrder.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$AdminOrderListToJson(AdminOrderList instance) =>
    <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
