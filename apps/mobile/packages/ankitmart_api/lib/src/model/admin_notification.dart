//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/admin_notification_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_notification.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminNotification {
  /// Returns a new [AdminNotification] instance.
  AdminNotification({
    required this.id,

    required this.type,

    required this.orderId,

    required this.orderNo,

    required this.message,

    required this.createdAt,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(
    name: r'type',
    required: true,
    includeIfNull: false,
    unknownEnumValue: AdminNotificationType.unknownDefaultOpenApi,
  )
  final AdminNotificationType type;

  @JsonKey(name: r'orderId', required: true, includeIfNull: false)
  final String orderId;

  @JsonKey(name: r'orderNo', required: true, includeIfNull: false)
  final String orderNo;

  @JsonKey(name: r'message', required: true, includeIfNull: false)
  final String message;

  @JsonKey(name: r'createdAt', required: true, includeIfNull: false)
  final DateTime createdAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminNotification &&
          other.id == id &&
          other.type == type &&
          other.orderId == orderId &&
          other.orderNo == orderNo &&
          other.message == message &&
          other.createdAt == createdAt;

  @override
  int get hashCode =>
      id.hashCode +
      type.hashCode +
      orderId.hashCode +
      orderNo.hashCode +
      message.hashCode +
      createdAt.hashCode;

  factory AdminNotification.fromJson(Map<String, dynamic> json) =>
      _$AdminNotificationFromJson(json);

  Map<String, dynamic> toJson() => _$AdminNotificationToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
