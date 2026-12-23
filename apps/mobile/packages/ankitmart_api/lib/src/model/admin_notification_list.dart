//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/admin_notification.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_notification_list.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminNotificationList {
  /// Returns a new [AdminNotificationList] instance.
  AdminNotificationList({required this.items});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<AdminNotification> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminNotificationList && other.items == items;

  @override
  int get hashCode => items.hashCode;

  factory AdminNotificationList.fromJson(Map<String, dynamic> json) =>
      _$AdminNotificationListFromJson(json);

  Map<String, dynamic> toJson() => _$AdminNotificationListToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
