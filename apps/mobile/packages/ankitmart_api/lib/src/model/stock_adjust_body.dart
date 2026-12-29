//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'stock_adjust_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StockAdjustBody {
  /// Returns a new [StockAdjustBody] instance.
  StockAdjustBody({this.change, this.setToZero, this.expectedStock});

  // maximum: 10000
  @JsonKey(name: r'change', required: false, includeIfNull: false)
  final int? change;

  @JsonKey(name: r'setToZero', required: false, includeIfNull: false)
  final bool? setToZero;

  // minimum: 0
  @JsonKey(name: r'expectedStock', required: false, includeIfNull: false)
  final int? expectedStock;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StockAdjustBody &&
          other.change == change &&
          other.setToZero == setToZero &&
          other.expectedStock == expectedStock;

  @override
  int get hashCode =>
      change.hashCode + setToZero.hashCode + expectedStock.hashCode;

  factory StockAdjustBody.fromJson(Map<String, dynamic> json) =>
      _$StockAdjustBodyFromJson(json);

  Map<String, dynamic> toJson() => _$StockAdjustBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
