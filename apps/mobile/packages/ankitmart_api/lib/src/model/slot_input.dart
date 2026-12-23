//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'slot_input.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SlotInput {
  /// Returns a new [SlotInput] instance.
  SlotInput({
    required this.label,

    required this.startTime,

    this.isActive = true,
  });

  @JsonKey(name: r'label', required: true, includeIfNull: false)
  final String label;

  @JsonKey(name: r'startTime', required: true, includeIfNull: false)
  final String startTime;

  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )
  final bool? isActive;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SlotInput &&
          other.label == label &&
          other.startTime == startTime &&
          other.isActive == isActive;

  @override
  int get hashCode => label.hashCode + startTime.hashCode + isActive.hashCode;

  factory SlotInput.fromJson(Map<String, dynamic> json) =>
      _$SlotInputFromJson(json);

  Map<String, dynamic> toJson() => _$SlotInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
