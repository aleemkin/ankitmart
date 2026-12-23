//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum AdminNotificationType {
  @JsonValue(r'new_order')
  newOrder(r'new_order'),
  @JsonValue(r'utr_submitted')
  utrSubmitted(r'utr_submitted'),
  @JsonValue(r'customer_cancelled')
  customerCancelled(r'customer_cancelled'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const AdminNotificationType(this.value);

  final String value;

  @override
  String toString() => value;
}
