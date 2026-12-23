//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/product.dart';
import 'package:json_annotation/json_annotation.dart';

part 'product_page.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ProductPage {
  /// Returns a new [ProductPage] instance.
  ProductPage({
    required this.items,

    required this.page,

    required this.hasMore,

    required this.total,
  });

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<Product> items;

  @JsonKey(name: r'page', required: true, includeIfNull: false)
  final int page;

  @JsonKey(name: r'hasMore', required: true, includeIfNull: false)
  final bool hasMore;

  @JsonKey(name: r'total', required: true, includeIfNull: false)
  final int total;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ProductPage &&
          other.items == items &&
          other.page == page &&
          other.hasMore == hasMore &&
          other.total == total;

  @override
  int get hashCode =>
      items.hashCode + page.hashCode + hasMore.hashCode + total.hashCode;

  factory ProductPage.fromJson(Map<String, dynamic> json) =>
      _$ProductPageFromJson(json);

  Map<String, dynamic> toJson() => _$ProductPageToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
