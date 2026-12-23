//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum PaymentStatus {
  @JsonValue(r'pending')
  pending(r'pending'),
  @JsonValue(r'submitted')
  submitted(r'submitted'),
  @JsonValue(r'verified')
  verified(r'verified'),
  @JsonValue(r'rejected')
  rejected(r'rejected'),
  @JsonValue(r'collected')
  collected(r'collected'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const PaymentStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
