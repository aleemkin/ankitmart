//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_status_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminStatusBody {
  /// Returns a new [AdminStatusBody] instance.
  AdminStatusBody({required this.status, this.reason});

  @JsonKey(
    name: r'status',
    required: true,
    includeIfNull: false,
    unknownEnumValue: AdminStatusBodyStatusEnum.unknownDefaultOpenApi,
  )
  final AdminStatusBodyStatusEnum status;

  @JsonKey(name: r'reason', required: false, includeIfNull: false)
  final String? reason;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminStatusBody &&
          other.status == status &&
          other.reason == reason;

  @override
  int get hashCode => status.hashCode + reason.hashCode;

  factory AdminStatusBody.fromJson(Map<String, dynamic> json) =>
      _$AdminStatusBodyFromJson(json);

  Map<String, dynamic> toJson() => _$AdminStatusBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum AdminStatusBodyStatusEnum {
  @JsonValue(r'confirmed')
  confirmed(r'confirmed'),
  @JsonValue(r'packed')
  packed(r'packed'),
  @JsonValue(r'out_for_delivery')
  outForDelivery(r'out_for_delivery'),
  @JsonValue(r'cancelled')
  cancelled(r'cancelled'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const AdminStatusBodyStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
