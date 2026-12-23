//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cart_item_input.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CartItemInput {
  /// Returns a new [CartItemInput] instance.
  CartItemInput({
    required this.productId,

    required this.variantId,

    required this.qty,
  });

  @JsonKey(name: r'productId', required: true, includeIfNull: false)
  final String productId;

  @JsonKey(name: r'variantId', required: true, includeIfNull: false)
  final String variantId;

  // minimum: 1
  // maximum: 50
  @JsonKey(name: r'qty', required: true, includeIfNull: false)
  final int qty;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CartItemInput &&
          other.productId == productId &&
          other.variantId == variantId &&
          other.qty == qty;

  @override
  int get hashCode => productId.hashCode + variantId.hashCode + qty.hashCode;

  factory CartItemInput.fromJson(Map<String, dynamic> json) =>
      _$CartItemInputFromJson(json);

  Map<String, dynamic> toJson() => _$CartItemInputToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
