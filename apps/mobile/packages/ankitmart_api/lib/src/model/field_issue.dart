//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'field_issue.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FieldIssue {
  /// Returns a new [FieldIssue] instance.
  FieldIssue({required this.path, required this.message});

  @JsonKey(name: r'path', required: true, includeIfNull: false)
  final String path;

  @JsonKey(name: r'message', required: true, includeIfNull: false)
  final String message;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is FieldIssue && other.path == path && other.message == message;

  @override
  int get hashCode => path.hashCode + message.hashCode;

  factory FieldIssue.fromJson(Map<String, dynamic> json) =>
      _$FieldIssueFromJson(json);

  Map<String, dynamic> toJson() => _$FieldIssueToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
