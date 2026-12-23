//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum PaymentMethod {
  @JsonValue(r'cod')
  cod(r'cod'),
  @JsonValue(r'upi')
  upi(r'upi'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const PaymentMethod(this.value);

  final String value;

  @override
  String toString() => value;
}
