//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/pincode.dart';
import 'package:json_annotation/json_annotation.dart';

part 'pincode_list.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PincodeList {
  /// Returns a new [PincodeList] instance.
  PincodeList({required this.items});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<Pincode> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is PincodeList && other.items == items;

  @override
  int get hashCode => items.hashCode;

  factory PincodeList.fromJson(Map<String, dynamic> json) =>
      _$PincodeListFromJson(json);

  Map<String, dynamic> toJson() => _$PincodeListToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
