//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/image_ref.dart';
import 'package:json_annotation/json_annotation.dart';

part 'banner.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Banner {
  /// Returns a new [Banner] instance.
  Banner({
    required this.id,

    required this.image,

    required this.sortOrder,

    required this.isActive,

    this.startsAt,

    this.endsAt,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'image', required: true, includeIfNull: true)
  final ImageRef? image;

  @JsonKey(name: r'sortOrder', required: true, includeIfNull: false)
  final int sortOrder;

  @JsonKey(name: r'isActive', required: true, includeIfNull: false)
  final bool isActive;

  @JsonKey(name: r'startsAt', required: false, includeIfNull: false)
  final DateTime? startsAt;

  @JsonKey(name: r'endsAt', required: false, includeIfNull: false)
  final DateTime? endsAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Banner &&
          other.id == id &&
          other.image == image &&
          other.sortOrder == sortOrder &&
          other.isActive == isActive &&
          other.startsAt == startsAt &&
          other.endsAt == endsAt;

  @override
  int get hashCode =>
      id.hashCode +
      (image == null ? 0 : image.hashCode) +
      sortOrder.hashCode +
      isActive.hashCode +
      startsAt.hashCode +
      endsAt.hashCode;

  factory Banner.fromJson(Map<String, dynamic> json) => _$BannerFromJson(json);

  Map<String, dynamic> toJson() => _$BannerToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
