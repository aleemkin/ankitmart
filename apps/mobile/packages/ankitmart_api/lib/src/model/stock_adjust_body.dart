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
  StockAdjustBody({this.change, this.setToZero});

  @JsonKey(name: r'change', required: false, includeIfNull: false)
  final int? change;

  @JsonKey(name: r'setToZero', required: false, includeIfNull: false)
  final bool? setToZero;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StockAdjustBody &&
          other.change == change &&
          other.setToZero == setToZero;

  @override
  int get hashCode => change.hashCode + setToZero.hashCode;

  factory StockAdjustBody.fromJson(Map<String, dynamic> json) =>
      _$StockAdjustBodyFromJson(json);

  Map<String, dynamic> toJson() => _$StockAdjustBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
