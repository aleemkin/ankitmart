//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'image_ref.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ImageRef {
  /// Returns a new [ImageRef] instance.
  ImageRef({required this.id, required this.url});

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'url', required: true, includeIfNull: false)
  final String url;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImageRef && other.id == id && other.url == url;

  @override
  int get hashCode => id.hashCode + url.hashCode;

  factory ImageRef.fromJson(Map<String, dynamic> json) =>
      _$ImageRefFromJson(json);

  Map<String, dynamic> toJson() => _$ImageRefToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
