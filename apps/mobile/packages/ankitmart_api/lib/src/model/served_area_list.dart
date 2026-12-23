//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/served_area.dart';
import 'package:json_annotation/json_annotation.dart';

part 'served_area_list.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ServedAreaList {
  /// Returns a new [ServedAreaList] instance.
  ServedAreaList({required this.items});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<ServedArea> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is ServedAreaList && other.items == items;

  @override
  int get hashCode => items.hashCode;

  factory ServedAreaList.fromJson(Map<String, dynamic> json) =>
      _$ServedAreaListFromJson(json);

  Map<String, dynamic> toJson() => _$ServedAreaListToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
