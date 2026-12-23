//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'stock_result.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StockResult {
  /// Returns a new [StockResult] instance.
  StockResult({required this.stock});

  // minimum: 0
  @JsonKey(name: r'stock', required: true, includeIfNull: false)
  final int stock;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is StockResult && other.stock == stock;

  @override
  int get hashCode => stock.hashCode;

  factory StockResult.fromJson(Map<String, dynamic> json) =>
      _$StockResultFromJson(json);

  Map<String, dynamic> toJson() => _$StockResultToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
