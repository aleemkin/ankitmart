//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/client_kind.dart';
import 'package:json_annotation/json_annotation.dart';

part 'firebase_login_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FirebaseLoginBody {
  /// Returns a new [FirebaseLoginBody] instance.
  FirebaseLoginBody({required this.idToken, required this.client});

  @JsonKey(name: r'idToken', required: true, includeIfNull: false)
  final String idToken;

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
      other is FirebaseLoginBody &&
          other.idToken == idToken &&
          other.client == client;

  @override
  int get hashCode => idToken.hashCode + client.hashCode;

  factory FirebaseLoginBody.fromJson(Map<String, dynamic> json) =>
      _$FirebaseLoginBodyFromJson(json);

  Map<String, dynamic> toJson() => _$FirebaseLoginBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
