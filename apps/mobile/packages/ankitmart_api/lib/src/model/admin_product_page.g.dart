// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_product_page.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminProductPage _$AdminProductPageFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminProductPage', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['items', 'page', 'hasMore', 'total'],
      );
      final val = AdminProductPage(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => AdminProduct.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        page: $checkedConvert('page', (v) => (v as num).toInt()),
        hasMore: $checkedConvert('hasMore', (v) => v as bool),
        total: $checkedConvert('total', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$AdminProductPageToJson(AdminProductPage instance) =>
    <String, dynamic>{
      'items': instance.items.map((e) => e.toJson()).toList(),
      'page': instance.page,
      'hasMore': instance.hasMore,
      'total': instance.total,
    };
