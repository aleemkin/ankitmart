//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/cart_line_problem.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cart_line.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CartLine {
  /// Returns a new [CartLine] instance.
  CartLine({
    required this.productId,

    required this.variantId,

    required this.name,

    required this.variantLabel,

    required this.image,

    required this.price,

    required this.mrp,

    required this.qty,

    required this.stock,

    required this.problem,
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

  // minimum: 0
  @JsonKey(name: r'stock', required: true, includeIfNull: false)
  final int stock;

  @JsonKey(
    name: r'problem',
    required: true,
    includeIfNull: true,
    unknownEnumValue: CartLineProblem.unknownDefaultOpenApi,
  )
  final CartLineProblem? problem;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CartLine &&
          other.productId == productId &&
          other.variantId == variantId &&
          other.name == name &&
          other.variantLabel == variantLabel &&
          other.image == image &&
          other.price == price &&
          other.mrp == mrp &&
          other.qty == qty &&
          other.stock == stock &&
          other.problem == problem;

  @override
  int get hashCode =>
      productId.hashCode +
      variantId.hashCode +
      name.hashCode +
      variantLabel.hashCode +
      (image == null ? 0 : image.hashCode) +
      price.hashCode +
      mrp.hashCode +
      qty.hashCode +
      stock.hashCode +
      (problem == null ? 0 : problem.hashCode);

  factory CartLine.fromJson(Map<String, dynamic> json) =>
      _$CartLineFromJson(json);

  Map<String, dynamic> toJson() => _$CartLineToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
