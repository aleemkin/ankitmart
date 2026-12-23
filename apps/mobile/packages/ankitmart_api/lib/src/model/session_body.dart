//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/client_kind.dart';
import 'package:json_annotation/json_annotation.dart';

part 'session_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SessionBody {
  /// Returns a new [SessionBody] instance.
  SessionBody({required this.client, this.refreshToken, this.fcmToken});

  @JsonKey(
    name: r'client',
    required: true,
    includeIfNull: false,
    unknownEnumValue: ClientKind.unknownDefaultOpenApi,
  )
  final ClientKind client;

  @JsonKey(name: r'refreshToken', required: false, includeIfNull: false)
  final String? refreshToken;

  @JsonKey(name: r'fcmToken', required: false, includeIfNull: false)
  final String? fcmToken;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SessionBody &&
          other.client == client &&
          other.refreshToken == refreshToken &&
          other.fcmToken == fcmToken;

  @override
  int get hashCode =>
      client.hashCode + refreshToken.hashCode + fcmToken.hashCode;

  factory SessionBody.fromJson(Map<String, dynamic> json) =>
      _$SessionBodyFromJson(json);

  Map<String, dynamic> toJson() => _$SessionBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
