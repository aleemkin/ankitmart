//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/app_theme.dart';
import 'package:json_annotation/json_annotation.dart';

part 'settings.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Settings {
  /// Returns a new [Settings] instance.
  Settings({
    required this.shopName,

    required this.shopPhone,

    required this.upiVpa,

    required this.codEnabled,

    required this.upiEnabled,

    required this.expressEnabled,

    required this.minOrderValue,

    required this.deliveryFee,

    required this.expressFee,

    required this.storeOpen,

    required this.appTheme,
  });

  @JsonKey(name: r'shopName', required: true, includeIfNull: false)
  final String shopName;

  @JsonKey(name: r'shopPhone', required: true, includeIfNull: false)
  final String shopPhone;

  @JsonKey(name: r'upiVpa', required: true, includeIfNull: false)
  final String upiVpa;

  @JsonKey(name: r'codEnabled', required: true, includeIfNull: false)
  final bool codEnabled;

  @JsonKey(name: r'upiEnabled', required: true, includeIfNull: false)
  final bool upiEnabled;

  @JsonKey(name: r'expressEnabled', required: true, includeIfNull: false)
  final bool expressEnabled;

  // minimum: 0
  @JsonKey(name: r'minOrderValue', required: true, includeIfNull: false)
  final int minOrderValue;

  // minimum: 0
  @JsonKey(name: r'deliveryFee', required: true, includeIfNull: false)
  final int deliveryFee;

  // minimum: 0
  @JsonKey(name: r'expressFee', required: true, includeIfNull: false)
  final int expressFee;

  @JsonKey(name: r'storeOpen', required: true, includeIfNull: false)
  final bool storeOpen;

  @JsonKey(
    name: r'appTheme',
    required: true,
    includeIfNull: false,
    unknownEnumValue: AppTheme.unknownDefaultOpenApi,
  )
  final AppTheme appTheme;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Settings &&
          other.shopName == shopName &&
          other.shopPhone == shopPhone &&
          other.upiVpa == upiVpa &&
          other.codEnabled == codEnabled &&
          other.upiEnabled == upiEnabled &&
          other.expressEnabled == expressEnabled &&
          other.minOrderValue == minOrderValue &&
          other.deliveryFee == deliveryFee &&
          other.expressFee == expressFee &&
          other.storeOpen == storeOpen &&
          other.appTheme == appTheme;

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
      storeOpen.hashCode +
      appTheme.hashCode;

  factory Settings.fromJson(Map<String, dynamic> json) =>
      _$SettingsFromJson(json);

  Map<String, dynamic> toJson() => _$SettingsToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
