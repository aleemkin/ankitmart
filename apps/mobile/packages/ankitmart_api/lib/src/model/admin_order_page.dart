//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/admin_order.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_order_page.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOrderPage {
  /// Returns a new [AdminOrderPage] instance.
  AdminOrderPage({
    required this.items,

    required this.page,

    required this.hasMore,

    required this.total,
  });

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<AdminOrder> items;

  @JsonKey(name: r'page', required: true, includeIfNull: false)
  final int page;

  @JsonKey(name: r'hasMore', required: true, includeIfNull: false)
  final bool hasMore;

  @JsonKey(name: r'total', required: true, includeIfNull: false)
  final int total;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AdminOrderPage &&
          other.items == items &&
          other.page == page &&
          other.hasMore == hasMore &&
          other.total == total;

  @override
  int get hashCode =>
      items.hashCode + page.hashCode + hasMore.hashCode + total.hashCode;

  factory AdminOrderPage.fromJson(Map<String, dynamic> json) =>
      _$AdminOrderPageFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOrderPageToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
