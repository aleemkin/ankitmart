//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/admin_session_admin.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_session.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminSession {
  /// Returns a new [AdminSession] instance.
  AdminSession({
    required this.accessToken,

    required this.expiresAt,

    this.refreshToken,

    required this.admin,
  });

  @JsonKey(name: r'accessToken', required: true, includeIfNull: false)
  final String accessToken;

  @JsonKey(name: r'expiresAt', required: true, includeIfNull: false)
  final DateTime expiresAt;

  @JsonKey(name: r'refreshToken', required: false, includeIfNull: false)
  final String? refreshToken;

  @JsonKey(name: r'admin', required: true, includeIfNull: false)
  final AdminSessionAdmin admin;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminSession &&
          other.accessToken == accessToken &&
          other.expiresAt == expiresAt &&
          other.refreshToken == refreshToken &&
          other.admin == admin;

  @override
  int get hashCode =>
      accessToken.hashCode +
      expiresAt.hashCode +
      refreshToken.hashCode +
      admin.hashCode;

  factory AdminSession.fromJson(Map<String, dynamic> json) =>
      _$AdminSessionFromJson(json);

  Map<String, dynamic> toJson() => _$AdminSessionToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
