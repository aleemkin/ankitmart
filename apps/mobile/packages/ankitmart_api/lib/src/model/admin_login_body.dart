//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/client_kind.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_login_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminLoginBody {
  /// Returns a new [AdminLoginBody] instance.
  AdminLoginBody({
    required this.username,

    required this.password,

    required this.client,
  });

  @JsonKey(name: r'username', required: true, includeIfNull: false)
  final String username;

  @JsonKey(name: r'password', required: true, includeIfNull: false)
  final String password;

  @JsonKey(
    name: r'client',
    required: true,
    includeIfNull: false,
    unknownEnumValue: ClientKind.unknownDefaultOpenApi,
  )
  final ClientKind client;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminLoginBody &&
          other.username == username &&
          other.password == password &&
          other.client == client;

  @override
  int get hashCode => username.hashCode + password.hashCode + client.hashCode;

  factory AdminLoginBody.fromJson(Map<String, dynamic> json) =>
      _$AdminLoginBodyFromJson(json);

  Map<String, dynamic> toJson() => _$AdminLoginBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
