//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/error_code.dart';
import 'package:ankitmart_api/src/model/field_issue.dart';
import 'package:json_annotation/json_annotation.dart';

part 'api_error_error.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ApiErrorError {
  /// Returns a new [ApiErrorError] instance.
  ApiErrorError({required this.code, required this.message, this.issues});

  @JsonKey(
    name: r'code',
    required: true,
    includeIfNull: false,
    unknownEnumValue: ErrorCode.unknownDefaultOpenApi,
  )
  final ErrorCode code;

  @JsonKey(name: r'message', required: true, includeIfNull: false)
  final String message;

  @JsonKey(name: r'issues', required: false, includeIfNull: false)
  final List<FieldIssue>? issues;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ApiErrorError &&
          other.code == code &&
          other.message == message &&
          other.issues == issues;

  @override
  int get hashCode => code.hashCode + message.hashCode + issues.hashCode;

  factory ApiErrorError.fromJson(Map<String, dynamic> json) =>
      _$ApiErrorErrorFromJson(json);

  Map<String, dynamic> toJson() => _$ApiErrorErrorToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
