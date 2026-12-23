//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/me.dart';
import 'package:json_annotation/json_annotation.dart';

part 'user_session.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UserSession {
  /// Returns a new [UserSession] instance.
  UserSession({
    required this.accessToken,

    required this.expiresAt,

    this.refreshToken,

    required this.user,

    required this.needsName,
  });

  @JsonKey(name: r'accessToken', required: true, includeIfNull: false)
  final String accessToken;

  @JsonKey(name: r'expiresAt', required: true, includeIfNull: false)
  final DateTime expiresAt;

  @JsonKey(name: r'refreshToken', required: false, includeIfNull: false)
  final String? refreshToken;

  @JsonKey(name: r'user', required: true, includeIfNull: false)
  final Me user;

  @JsonKey(name: r'needsName', required: true, includeIfNull: false)
  final bool needsName;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UserSession &&
          other.accessToken == accessToken &&
          other.expiresAt == expiresAt &&
          other.refreshToken == refreshToken &&
          other.user == user &&
          other.needsName == needsName;

  @override
  int get hashCode =>
      accessToken.hashCode +
      expiresAt.hashCode +
      refreshToken.hashCode +
      user.hashCode +
      needsName.hashCode;

  factory UserSession.fromJson(Map<String, dynamic> json) =>
      _$UserSessionFromJson(json);

  Map<String, dynamic> toJson() => _$UserSessionToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
