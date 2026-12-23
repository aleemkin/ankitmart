//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'banner_input.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BannerInput {
  /// Returns a new [BannerInput] instance.
  BannerInput({
    required this.imageId,

    this.sortOrder,

    this.isActive = true,

    this.startsAt,

    this.endsAt,
  });

  @JsonKey(name: r'imageId', required: true, includeIfNull: false)
  final String imageId;

  // minimum: 0
  @JsonKey(name: r'sortOrder', required: false, includeIfNull: false)
  final int? sortOrder;

  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )
  final bool? isActive;

  @JsonKey(name: r'startsAt', required: false, includeIfNull: false)
  final DateTime? startsAt;

  @JsonKey(name: r'endsAt', required: false, includeIfNull: false)
  final DateTime? endsAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BannerInput &&
          other.imageId == imageId &&
          other.sortOrder == sortOrder &&
          other.isActive == isActive &&
          other.startsAt == startsAt &&
          other.endsAt == endsAt;

  @override
  int get hashCode =>
      imageId.hashCode +
      sortOrder.hashCode +
      isActive.hashCode +
      startsAt.hashCode +
      endsAt.hashCode;

  factory BannerInput.fromJson(Map<String, dynamic> json) =>
      _$BannerInputFromJson(json);

  Map<String, dynamic> toJson() => _$BannerInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
