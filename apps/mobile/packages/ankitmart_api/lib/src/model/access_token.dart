//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'access_token.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AccessToken {
  /// Returns a new [AccessToken] instance.
  AccessToken({
    required this.accessToken,

    required this.expiresAt,

    this.refreshToken,
  });

  @JsonKey(name: r'accessToken', required: true, includeIfNull: false)
  final String accessToken;

  @JsonKey(name: r'expiresAt', required: true, includeIfNull: false)
  final DateTime expiresAt;

  @JsonKey(name: r'refreshToken', required: false, includeIfNull: false)
  final String? refreshToken;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AccessToken &&
          other.accessToken == accessToken &&
          other.expiresAt == expiresAt &&
          other.refreshToken == refreshToken;

  @override
  int get hashCode =>
      accessToken.hashCode + expiresAt.hashCode + refreshToken.hashCode;

  factory AccessToken.fromJson(Map<String, dynamic> json) =>
      _$AccessTokenFromJson(json);

  Map<String, dynamic> toJson() => _$AccessTokenToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
