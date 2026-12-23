// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'banner_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BannerList _$BannerListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('BannerList', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items']);
      final val = BannerList(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => Banner.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$BannerListToJson(BannerList instance) =>
    <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
