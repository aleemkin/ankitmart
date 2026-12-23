//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/cart_line.dart';
import 'package:ankitmart_api/src/model/quote_blocker.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cart_quote.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CartQuote {
  /// Returns a new [CartQuote] instance.
  CartQuote({
    required this.lines,

    required this.subtotal,

    required this.deliveryFee,

    required this.expressFee,

    required this.total,

    required this.minOrderValue,

    required this.canOrder,

    required this.blockers,
  });

  @JsonKey(name: r'lines', required: true, includeIfNull: false)
  final List<CartLine> lines;

  // minimum: 0
  @JsonKey(name: r'subtotal', required: true, includeIfNull: false)
  final int subtotal;

  // minimum: 0
  @JsonKey(name: r'deliveryFee', required: true, includeIfNull: false)
  final int deliveryFee;

  // minimum: 0
  @JsonKey(name: r'expressFee', required: true, includeIfNull: false)
  final int expressFee;

  // minimum: 0
  @JsonKey(name: r'total', required: true, includeIfNull: false)
  final int total;

  // minimum: 0
  @JsonKey(name: r'minOrderValue', required: true, includeIfNull: false)
  final int minOrderValue;

  @JsonKey(name: r'canOrder', required: true, includeIfNull: false)
  final bool canOrder;

  @JsonKey(name: r'blockers', required: true, includeIfNull: false)
  final List<QuoteBlocker> blockers;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CartQuote &&
          other.lines == lines &&
          other.subtotal == subtotal &&
          other.deliveryFee == deliveryFee &&
          other.expressFee == expressFee &&
          other.total == total &&
          other.minOrderValue == minOrderValue &&
          other.canOrder == canOrder &&
          other.blockers == blockers;

  @override
  int get hashCode =>
      lines.hashCode +
      subtotal.hashCode +
      deliveryFee.hashCode +
      expressFee.hashCode +
      total.hashCode +
      minOrderValue.hashCode +
      canOrder.hashCode +
      blockers.hashCode;

  factory CartQuote.fromJson(Map<String, dynamic> json) =>
      _$CartQuoteFromJson(json);

  Map<String, dynamic> toJson() => _$CartQuoteToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
