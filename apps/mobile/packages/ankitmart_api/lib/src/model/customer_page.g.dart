// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customer_page.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CustomerPage _$CustomerPageFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CustomerPage', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['items', 'page', 'hasMore', 'total'],
      );
      final val = CustomerPage(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => Customer.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        page: $checkedConvert('page', (v) => (v as num).toInt()),
        hasMore: $checkedConvert('hasMore', (v) => v as bool),
        total: $checkedConvert('total', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$CustomerPageToJson(CustomerPage instance) =>
    <String, dynamic>{
      'items': instance.items.map((e) => e.toJson()).toList(),
      'page': instance.page,
      'hasMore': instance.hasMore,
      'total': instance.total,
    };
