// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_order.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOrder _$AdminOrderFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminOrder', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'orderNo',
          'status',
          'items',
          'address',
          'delivery',
          'amounts',
          'payment',
          'statusHistory',
          'canCancel',
          'createdAt',
          'customer',
        ],
      );
      final val = AdminOrder(
        id: $checkedConvert('id', (v) => v as String),
        orderNo: $checkedConvert('orderNo', (v) => v as String),
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(
            _$OrderStatusEnumMap,
            v,
            unknownValue: OrderStatus.unknownDefaultOpenApi,
          ),
        ),
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => OrderItem.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        address: $checkedConvert(
          'address',
          (v) => OrderAddress.fromJson(v as Map<String, dynamic>),
        ),
        delivery: $checkedConvert(
          'delivery',
          (v) => OrderDelivery.fromJson(v as Map<String, dynamic>),
        ),
        amounts: $checkedConvert(
          'amounts',
          (v) => OrderAmounts.fromJson(v as Map<String, dynamic>),
        ),
        payment: $checkedConvert(
          'payment',
          (v) => OrderPayment.fromJson(v as Map<String, dynamic>),
        ),
        statusHistory: $checkedConvert(
          'statusHistory',
          (v) => (v as List<dynamic>)
              .map((e) => StatusChange.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        cancelReason: $checkedConvert('cancelReason', (v) => v as String?),
        canCancel: $checkedConvert('canCancel', (v) => v as bool),
        upiLink: $checkedConvert('upiLink', (v) => v as String?),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
        customer: $checkedConvert(
          'customer',
          (v) => AdminOrderCustomer.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$AdminOrderToJson(AdminOrder instance) =>
    <String, dynamic>{
      'id': instance.id,
      'orderNo': instance.orderNo,
      'status': _$OrderStatusEnumMap[instance.status]!,
      'items': instance.items.map((e) => e.toJson()).toList(),
      'address': instance.address.toJson(),
      'delivery': instance.delivery.toJson(),
      'amounts': instance.amounts.toJson(),
      'payment': instance.payment.toJson(),
      'statusHistory': instance.statusHistory.map((e) => e.toJson()).toList(),
      'cancelReason': ?instance.cancelReason,
      'canCancel': instance.canCancel,
      'upiLink': ?instance.upiLink,
      'createdAt': instance.createdAt.toIso8601String(),
      'customer': instance.customer.toJson(),
    };

const _$OrderStatusEnumMap = {
  OrderStatus.placed: 'placed',
  OrderStatus.confirmed: 'confirmed',
  OrderStatus.packed: 'packed',
  OrderStatus.outForDelivery: 'out_for_delivery',
  OrderStatus.delivered: 'delivered',
  OrderStatus.cancelled: 'cancelled',
  OrderStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
