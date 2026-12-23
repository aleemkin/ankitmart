//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'upload_result.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UploadResult {
  /// Returns a new [UploadResult] instance.
  UploadResult({required this.id, required this.url});

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'url', required: true, includeIfNull: false)
  final String url;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UploadResult && other.id == id && other.url == url;

  @override
  int get hashCode => id.hashCode + url.hashCode;

  factory UploadResult.fromJson(Map<String, dynamic> json) =>
      _$UploadResultFromJson(json);

  Map<String, dynamic> toJson() => _$UploadResultToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
