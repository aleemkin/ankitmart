//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'refund_done_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RefundDoneBody {
  /// Returns a new [RefundDoneBody] instance.
  RefundDoneBody({this.note});

  @JsonKey(name: r'note', required: false, includeIfNull: false)
  final String? note;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is RefundDoneBody && other.note == note;

  @override
  int get hashCode => note.hashCode;

  factory RefundDoneBody.fromJson(Map<String, dynamic> json) =>
      _$RefundDoneBodyFromJson(json);

  Map<String, dynamic> toJson() => _$RefundDoneBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
