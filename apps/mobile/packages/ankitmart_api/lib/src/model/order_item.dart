//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'order_item.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderItem {
  /// Returns a new [OrderItem] instance.
  OrderItem({
    required this.productId,

    required this.variantId,

    required this.name,

    required this.variantLabel,

    required this.image,

    required this.price,

    required this.mrp,

    required this.qty,
  });

  @JsonKey(name: r'productId', required: true, includeIfNull: false)
  final String productId;

  @JsonKey(name: r'variantId', required: true, includeIfNull: false)
  final String variantId;

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'variantLabel', required: true, includeIfNull: false)
  final String variantLabel;

  @JsonKey(name: r'image', required: true, includeIfNull: true)
  final String? image;

  // minimum: 0
  @JsonKey(name: r'price', required: true, includeIfNull: false)
  final int price;

  // minimum: 0
  @JsonKey(name: r'mrp', required: true, includeIfNull: false)
  final int mrp;

  // minimum: 0
  @JsonKey(name: r'qty', required: true, includeIfNull: false)
  final int qty;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderItem &&
          other.productId == productId &&
          other.variantId == variantId &&
          other.name == name &&
          other.variantLabel == variantLabel &&
          other.image == image &&
          other.price == price &&
          other.mrp == mrp &&
          other.qty == qty;

  @override
  int get hashCode =>
      productId.hashCode +
      variantId.hashCode +
      name.hashCode +
      variantLabel.hashCode +
      (image == null ? 0 : image.hashCode) +
      price.hashCode +
      mrp.hashCode +
      qty.hashCode;

  factory OrderItem.fromJson(Map<String, dynamic> json) =>
      _$OrderItemFromJson(json);

  Map<String, dynamic> toJson() => _$OrderItemToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
