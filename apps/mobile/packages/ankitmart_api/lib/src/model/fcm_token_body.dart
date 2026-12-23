//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'fcm_token_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FcmTokenBody {
  /// Returns a new [FcmTokenBody] instance.
  FcmTokenBody({required this.token});

  @JsonKey(name: r'token', required: true, includeIfNull: false)
  final String token;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is FcmTokenBody && other.token == token;

  @override
  int get hashCode => token.hashCode;

  factory FcmTokenBody.fromJson(Map<String, dynamic> json) =>
      _$FcmTokenBodyFromJson(json);

  Map<String, dynamic> toJson() => _$FcmTokenBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
