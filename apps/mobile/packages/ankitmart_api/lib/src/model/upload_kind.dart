//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum UploadKind {
  @JsonValue(r'product')
  product(r'product'),
  @JsonValue(r'category')
  category(r'category'),
  @JsonValue(r'banner')
  banner(r'banner'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const UploadKind(this.value);

  final String value;

  @override
  String toString() => value;
}
