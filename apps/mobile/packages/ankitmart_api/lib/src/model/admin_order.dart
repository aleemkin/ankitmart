//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/order_payment.dart';
import 'package:ankitmart_api/src/model/admin_order_customer.dart';
import 'package:ankitmart_api/src/model/order_address.dart';
import 'package:ankitmart_api/src/model/order_amounts.dart';
import 'package:ankitmart_api/src/model/order_delivery.dart';
import 'package:ankitmart_api/src/model/order_status.dart';
import 'package:ankitmart_api/src/model/status_change.dart';
import 'package:ankitmart_api/src/model/order_item.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_order.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOrder {
  /// Returns a new [AdminOrder] instance.
  AdminOrder({
    required this.id,

    required this.orderNo,

    required this.status,

    required this.items,

    required this.address,

    required this.delivery,

    required this.amounts,

    required this.payment,

    required this.statusHistory,

    this.cancelReason,

    required this.canCancel,

    this.upiLink,

    required this.createdAt,

    required this.customer,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'orderNo', required: true, includeIfNull: false)
  final String orderNo;

  @JsonKey(
    name: r'status',
    required: true,
    includeIfNull: false,
    unknownEnumValue: OrderStatus.unknownDefaultOpenApi,
  )
  final OrderStatus status;

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<OrderItem> items;

  @JsonKey(name: r'address', required: true, includeIfNull: false)
  final OrderAddress address;

  @JsonKey(name: r'delivery', required: true, includeIfNull: false)
  final OrderDelivery delivery;

  @JsonKey(name: r'amounts', required: true, includeIfNull: false)
  final OrderAmounts amounts;

  @JsonKey(name: r'payment', required: true, includeIfNull: false)
  final OrderPayment payment;

  @JsonKey(name: r'statusHistory', required: true, includeIfNull: false)
  final List<StatusChange> statusHistory;

  @JsonKey(name: r'cancelReason', required: false, includeIfNull: false)
  final String? cancelReason;

  @JsonKey(name: r'canCancel', required: true, includeIfNull: false)
  final bool canCancel;

  @JsonKey(name: r'upiLink', required: false, includeIfNull: false)
  final String? upiLink;

  @JsonKey(name: r'createdAt', required: true, includeIfNull: false)
  final DateTime createdAt;

  @JsonKey(name: r'customer', required: true, includeIfNull: false)
  final AdminOrderCustomer customer;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminOrder &&
          other.id == id &&
          other.orderNo == orderNo &&
          other.status == status &&
          other.items == items &&
          other.address == address &&
          other.delivery == delivery &&
          other.amounts == amounts &&
          other.payment == payment &&
          other.statusHistory == statusHistory &&
          other.cancelReason == cancelReason &&
          other.canCancel == canCancel &&
          other.upiLink == upiLink &&
          other.createdAt == createdAt &&
          other.customer == customer;

  @override
  int get hashCode =>
      id.hashCode +
      orderNo.hashCode +
      status.hashCode +
      items.hashCode +
      address.hashCode +
      delivery.hashCode +
      amounts.hashCode +
      payment.hashCode +
      statusHistory.hashCode +
      cancelReason.hashCode +
      canCancel.hashCode +
      upiLink.hashCode +
      createdAt.hashCode +
      customer.hashCode;

  factory AdminOrder.fromJson(Map<String, dynamic> json) =>
      _$AdminOrderFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOrderToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
