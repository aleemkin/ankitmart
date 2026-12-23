//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum OrderStatus {
  @JsonValue(r'placed')
  placed(r'placed'),
  @JsonValue(r'confirmed')
  confirmed(r'confirmed'),
  @JsonValue(r'packed')
  packed(r'packed'),
  @JsonValue(r'out_for_delivery')
  outForDelivery(r'out_for_delivery'),
  @JsonValue(r'delivered')
  delivered(r'delivered'),
  @JsonValue(r'cancelled')
  cancelled(r'cancelled'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const OrderStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
