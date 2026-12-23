//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/slot.dart';
import 'package:json_annotation/json_annotation.dart';

part 'slot_list.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SlotList {
  /// Returns a new [SlotList] instance.
  SlotList({required this.items});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<Slot> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is SlotList && other.items == items;

  @override
  int get hashCode => items.hashCode;

  factory SlotList.fromJson(Map<String, dynamic> json) =>
      _$SlotListFromJson(json);

  Map<String, dynamic> toJson() => _$SlotListToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
