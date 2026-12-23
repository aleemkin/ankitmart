// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_page.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProductPage _$ProductPageFromJson(Map<String, dynamic> json) => $checkedCreate(
  'ProductPage',
  json,
  ($checkedConvert) {
    $checkKeys(json, requiredKeys: const ['items', 'page', 'hasMore', 'total']);
    final val = ProductPage(
      items: $checkedConvert(
        'items',
        (v) => (v as List<dynamic>)
            .map((e) => Product.fromJson(e as Map<String, dynamic>))
            .toList(),
      ),
      page: $checkedConvert('page', (v) => (v as num).toInt()),
      hasMore: $checkedConvert('hasMore', (v) => v as bool),
      total: $checkedConvert('total', (v) => (v as num).toInt()),
    );
    return val;
  },
);

Map<String, dynamic> _$ProductPageToJson(ProductPage instance) =>
    <String, dynamic>{
      'items': instance.items.map((e) => e.toJson()).toList(),
      'page': instance.page,
      'hasMore': instance.hasMore,
      'total': instance.total,
    };
