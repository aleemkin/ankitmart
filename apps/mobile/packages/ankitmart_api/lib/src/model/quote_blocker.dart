//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

enum QuoteBlocker {
  @JsonValue(r'items_need_attention')
  itemsNeedAttention(r'items_need_attention'),
  @JsonValue(r'below_min_order')
  belowMinOrder(r'below_min_order'),
  @JsonValue(r'store_closed')
  storeClosed(r'store_closed'),
  @JsonValue(r'pincode_not_served')
  pincodeNotServed(r'pincode_not_served'),
  @JsonValue(r'express_unavailable')
  expressUnavailable(r'express_unavailable'),
  @JsonValue(r'unknown_default_open_api')
  unknownDefaultOpenApi(r'unknown_default_open_api');

  const QuoteBlocker(this.value);

  final String value;

  @override
  String toString() => value;
}
