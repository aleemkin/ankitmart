// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_quote.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CartQuote _$CartQuoteFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CartQuote', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'lines',
          'subtotal',
          'deliveryFee',
          'expressFee',
          'total',
          'minOrderValue',
          'canOrder',
          'blockers',
        ],
      );
      final val = CartQuote(
        lines: $checkedConvert(
          'lines',
          (v) => (v as List<dynamic>)
              .map((e) => CartLine.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        subtotal: $checkedConvert('subtotal', (v) => (v as num).toInt()),
        deliveryFee: $checkedConvert('deliveryFee', (v) => (v as num).toInt()),
        expressFee: $checkedConvert('expressFee', (v) => (v as num).toInt()),
        total: $checkedConvert('total', (v) => (v as num).toInt()),
        minOrderValue: $checkedConvert(
          'minOrderValue',
          (v) => (v as num).toInt(),
        ),
        canOrder: $checkedConvert('canOrder', (v) => v as bool),
        blockers: $checkedConvert(
          'blockers',
          (v) => (v as List<dynamic>)
              .map((e) => $enumDecode(_$QuoteBlockerEnumMap, e))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CartQuoteToJson(CartQuote instance) => <String, dynamic>{
  'lines': instance.lines.map((e) => e.toJson()).toList(),
  'subtotal': instance.subtotal,
  'deliveryFee': instance.deliveryFee,
  'expressFee': instance.expressFee,
  'total': instance.total,
  'minOrderValue': instance.minOrderValue,
  'canOrder': instance.canOrder,
  'blockers': instance.blockers.map((e) => _$QuoteBlockerEnumMap[e]!).toList(),
};

const _$QuoteBlockerEnumMap = {
  QuoteBlocker.itemsNeedAttention: 'items_need_attention',
  QuoteBlocker.belowMinOrder: 'below_min_order',
  QuoteBlocker.storeClosed: 'store_closed',
  QuoteBlocker.pincodeNotServed: 'pincode_not_served',
  QuoteBlocker.expressUnavailable: 'express_unavailable',
  QuoteBlocker.unknownDefaultOpenApi: 'unknown_default_open_api',
};
