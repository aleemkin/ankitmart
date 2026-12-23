//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/cart_item_input.dart';
import 'package:ankitmart_api/src/model/delivery_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cart_quote_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CartQuoteBody {
  /// Returns a new [CartQuoteBody] instance.
  CartQuoteBody({
    required this.pincode,

    required this.items,

    this.deliveryType,
  });

  @JsonKey(name: r'pincode', required: true, includeIfNull: false)
  final String pincode;

  @JsonKey(name: r'items', required: true, includeIfNull: false)
  final List<CartItemInput> items;

  @JsonKey(
    name: r'deliveryType',
    required: false,
    includeIfNull: false,
    unknownEnumValue: DeliveryType.unknownDefaultOpenApi,
  )
  final DeliveryType? deliveryType;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CartQuoteBody &&
          other.pincode == pincode &&
          other.items == items &&
          other.deliveryType == deliveryType;

  @override
  int get hashCode => pincode.hashCode + items.hashCode + deliveryType.hashCode;

  factory CartQuoteBody.fromJson(Map<String, dynamic> json) =>
      _$CartQuoteBodyFromJson(json);

  Map<String, dynamic> toJson() => _$CartQuoteBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
