//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_me_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateMeBody {
  /// Returns a new [UpdateMeBody] instance.
  UpdateMeBody({required this.name});

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is UpdateMeBody && other.name == name;

  @override
  int get hashCode => name.hashCode;

  factory UpdateMeBody.fromJson(Map<String, dynamic> json) =>
      _$UpdateMeBodyFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateMeBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
