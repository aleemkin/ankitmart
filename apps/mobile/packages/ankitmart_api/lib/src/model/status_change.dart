//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/order_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'status_change.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StatusChange {
  /// Returns a new [StatusChange] instance.
  StatusChange({
    required this.status,

    required this.at,

    required this.by,

    this.note,
  });

  @JsonKey(
    name: r'status',
    required: true,
    includeIfNull: false,
    unknownEnumValue: OrderStatus.unknownDefaultOpenApi,
  )
  final OrderStatus status;

  @JsonKey(name: r'at', required: true, includeIfNull: false)
  final DateTime at;

  @JsonKey(
    name: r'by',
    required: true,
    includeIfNull: false,
    unknownEnumValue: StatusChangeByEnum.unknownDefaultOpenApi,
  )
  final StatusChangeByEnum by;

  @JsonKey(name: r'note', required: false, includeIfNull: false)
  final String? note;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StatusChange &&
          other.status == status &&
          other.at == at &&
          other.by == by &&
          other.note == note;

  @override
  int get hashCode =>
      status.hashCode + at.hashCode + by.hashCode + note.hashCode;

  factory StatusChange.fromJson(Map<String, dynamic> json) =>
      _$StatusChangeFromJson(json);

  Map<String, dynamic> toJson() => _$StatusChangeToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum StatusChangeByEnum {
  @JsonValue(r'customer')
  customer(r'customer'),
  @JsonValue(r'admin')
  admin(r'admin'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const StatusChangeByEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
