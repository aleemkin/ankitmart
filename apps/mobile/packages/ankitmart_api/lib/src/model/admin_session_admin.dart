//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_session_admin.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminSessionAdmin {
  /// Returns a new [AdminSessionAdmin] instance.
  AdminSessionAdmin({required this.id, required this.username});

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'username', required: true, includeIfNull: false)
  final String username;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminSessionAdmin &&
          other.id == id &&
          other.username == username;

  @override
  int get hashCode => id.hashCode + username.hashCode;

  factory AdminSessionAdmin.fromJson(Map<String, dynamic> json) =>
      _$AdminSessionAdminFromJson(json);

  Map<String, dynamic> toJson() => _$AdminSessionAdminToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
