//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_settings_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateSettingsBody {
  /// Returns a new [UpdateSettingsBody] instance.
  UpdateSettingsBody({
    this.shopName,

    this.shopPhone,

    this.upiVpa,

    this.codEnabled,

    this.upiEnabled,

    this.expressEnabled,

    this.minOrderValue,

    this.deliveryFee,

    this.expressFee,

    this.storeOpen,
  });

  @JsonKey(name: r'shopName', required: false, includeIfNull: false)
  final String? shopName;

  @JsonKey(name: r'shopPhone', required: false, includeIfNull: false)
  final String? shopPhone;

  @JsonKey(name: r'upiVpa', required: false, includeIfNull: false)
  final String? upiVpa;

  @JsonKey(name: r'codEnabled', required: false, includeIfNull: false)
  final bool? codEnabled;

  @JsonKey(name: r'upiEnabled', required: false, includeIfNull: false)
  final bool? upiEnabled;

  @JsonKey(name: r'expressEnabled', required: false, includeIfNull: false)
  final bool? expressEnabled;

  // minimum: 0
  @JsonKey(name: r'minOrderValue', required: false, includeIfNull: false)
  final int? minOrderValue;

  // minimum: 0
  @JsonKey(name: r'deliveryFee', required: false, includeIfNull: false)
  final int? deliveryFee;

  // minimum: 0
  @JsonKey(name: r'expressFee', required: false, includeIfNull: false)
  final int? expressFee;

  @JsonKey(name: r'storeOpen', required: false, includeIfNull: false)
  final bool? storeOpen;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UpdateSettingsBody &&
          other.shopName == shopName &&
          other.shopPhone == shopPhone &&
          other.upiVpa == upiVpa &&
          other.codEnabled == codEnabled &&
          other.upiEnabled == upiEnabled &&
          other.expressEnabled == expressEnabled &&
          other.minOrderValue == minOrderValue &&
          other.deliveryFee == deliveryFee &&
          other.expressFee == expressFee &&
          other.storeOpen == storeOpen;

  @override
  int get hashCode =>
      shopName.hashCode +
      shopPhone.hashCode +
      upiVpa.hashCode +
      codEnabled.hashCode +
      upiEnabled.hashCode +
      expressEnabled.hashCode +
      minOrderValue.hashCode +
      deliveryFee.hashCode +
      expressFee.hashCode +
      storeOpen.hashCode;

  factory UpdateSettingsBody.fromJson(Map<String, dynamic> json) =>
      _$UpdateSettingsBodyFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateSettingsBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
