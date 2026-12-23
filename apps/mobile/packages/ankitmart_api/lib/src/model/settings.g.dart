// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'settings.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Settings _$SettingsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Settings', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'shopName',
          'shopPhone',
          'upiVpa',
          'codEnabled',
          'upiEnabled',
          'expressEnabled',
          'minOrderValue',
          'deliveryFee',
          'expressFee',
          'storeOpen',
          'appTheme',
        ],
      );
      final val = Settings(
        shopName: $checkedConvert('shopName', (v) => v as String),
        shopPhone: $checkedConvert('shopPhone', (v) => v as String),
        upiVpa: $checkedConvert('upiVpa', (v) => v as String),
        codEnabled: $checkedConvert('codEnabled', (v) => v as bool),
        upiEnabled: $checkedConvert('upiEnabled', (v) => v as bool),
        expressEnabled: $checkedConvert('expressEnabled', (v) => v as bool),
        minOrderValue: $checkedConvert(
          'minOrderValue',
          (v) => (v as num).toInt(),
        ),
        deliveryFee: $checkedConvert('deliveryFee', (v) => (v as num).toInt()),
        expressFee: $checkedConvert('expressFee', (v) => (v as num).toInt()),
        storeOpen: $checkedConvert('storeOpen', (v) => v as bool),
        appTheme: $checkedConvert(
          'appTheme',
          (v) => $enumDecode(
            _$AppThemeEnumMap,
            v,
            unknownValue: AppTheme.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$SettingsToJson(Settings instance) => <String, dynamic>{
  'shopName': instance.shopName,
  'shopPhone': instance.shopPhone,
  'upiVpa': instance.upiVpa,
  'codEnabled': instance.codEnabled,
  'upiEnabled': instance.upiEnabled,
  'expressEnabled': instance.expressEnabled,
  'minOrderValue': instance.minOrderValue,
  'deliveryFee': instance.deliveryFee,
  'expressFee': instance.expressFee,
  'storeOpen': instance.storeOpen,
  'appTheme': _$AppThemeEnumMap[instance.appTheme]!,
};

const _$AppThemeEnumMap = {
  AppTheme.auto: 'auto',
  AppTheme.classic: 'classic',
  AppTheme.holi: 'holi',
  AppTheme.eid: 'eid',
  AppTheme.ganesh: 'ganesh',
  AppTheme.navratri: 'navratri',
  AppTheme.diwali: 'diwali',
  AppTheme.christmas: 'christmas',
  AppTheme.newYear: 'new_year',
  AppTheme.unknownDefaultOpenApi: 'unknown_default_open_api',
};
