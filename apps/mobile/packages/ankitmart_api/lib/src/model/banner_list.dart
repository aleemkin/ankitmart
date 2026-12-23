//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/banner.dart';
import 'package:json_annotation/json_annotation.dart';

part 'banner_list.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BannerList {
  /// Returns a new [BannerList] instance.
  BannerList({required this.items});

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<Banner> items;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is BannerList && other.items == items;

  @override
  int get hashCode => items.hashCode;

  factory BannerList.fromJson(Map<String, dynamic> json) =>
      _$BannerListFromJson(json);

  Map<String, dynamic> toJson() => _$BannerListToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
