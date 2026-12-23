//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/collected_via.dart';
import 'package:json_annotation/json_annotation.dart';

part 'collect_payment_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CollectPaymentBody {
  /// Returns a new [CollectPaymentBody] instance.
  CollectPaymentBody({required this.collectedVia});

  @JsonKey(
    name: r'collectedVia',
    required: true,
    includeIfNull: false,
    unknownEnumValue: CollectedVia.unknownDefaultOpenApi,
  )
  final CollectedVia collectedVia;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CollectPaymentBody && other.collectedVia == collectedVia;

  @override
  int get hashCode => collectedVia.hashCode;

  factory CollectPaymentBody.fromJson(Map<String, dynamic> json) =>
      _$CollectPaymentBodyFromJson(json);

  Map<String, dynamic> toJson() => _$CollectPaymentBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
