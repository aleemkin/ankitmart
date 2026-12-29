//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_order_customer.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOrderCustomer {
  /// Returns a new [AdminOrderCustomer] instance.
  AdminOrderCustomer({
    required this.id,

    required this.name,

    required this.phone,

    required this.isBlocked,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: true)
  final String? id;

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'phone', required: true, includeIfNull: false)
  final String phone;

  @JsonKey(name: r'isBlocked', required: true, includeIfNull: false)
  final bool isBlocked;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminOrderCustomer &&
          other.id == id &&
          other.name == name &&
          other.phone == phone &&
          other.isBlocked == isBlocked;

  @override
  int get hashCode =>
      (id == null ? 0 : id.hashCode) +
      name.hashCode +
      phone.hashCode +
      isBlocked.hashCode;

  factory AdminOrderCustomer.fromJson(Map<String, dynamic> json) =>
      _$AdminOrderCustomerFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOrderCustomerToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
