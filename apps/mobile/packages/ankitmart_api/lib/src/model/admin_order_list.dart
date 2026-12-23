//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/admin_order.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_order_list.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOrderList {
  /// Returns a new [AdminOrderList] instance.
  AdminOrderList({required this.items});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<AdminOrder> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is AdminOrderList && other.items == items;

  @override
  int get hashCode => items.hashCode;

  factory AdminOrderList.fromJson(Map<String, dynamic> json) =>
      _$AdminOrderListFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOrderListToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
