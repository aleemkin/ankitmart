//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum DeliveryType {
  @JsonValue(r'slot')
  slot(r'slot'),
  @JsonValue(r'express')
  express(r'express'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const DeliveryType(this.value);

  final String value;

  @override
  String toString() => value;
}
