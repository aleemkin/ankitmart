//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'order_amounts.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderAmounts {
  /// Returns a new [OrderAmounts] instance.
  OrderAmounts({
    required this.subtotal,

    required this.deliveryFee,

    required this.expressFee,

    required this.total,
  });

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

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderAmounts &&
          other.subtotal == subtotal &&
          other.deliveryFee == deliveryFee &&
          other.expressFee == expressFee &&
          other.total == total;

  @override
  int get hashCode =>
      subtotal.hashCode +
      deliveryFee.hashCode +
      expressFee.hashCode +
      total.hashCode;

  factory OrderAmounts.fromJson(Map<String, dynamic> json) =>
      _$OrderAmountsFromJson(json);

  Map<String, dynamic> toJson() => _$OrderAmountsToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
