//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum CartLineProblem {
  @JsonValue(r'unavailable')
  unavailable(r'unavailable'),
  @JsonValue(r'not_in_pincode')
  notInPincode(r'not_in_pincode'),
  @JsonValue(r'out_of_stock')
  outOfStock(r'out_of_stock'),
  @JsonValue(r'not_enough_stock')
  notEnoughStock(r'not_enough_stock'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const CartLineProblem(this.value);

  final String value;

  @override
  String toString() => value;
}
