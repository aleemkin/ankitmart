//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/payment_method.dart';
import 'package:ankitmart_api/src/model/payment_status.dart';
import 'package:ankitmart_api/src/model/collected_via.dart';
import 'package:ankitmart_api/src/model/refund.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_payment.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderPayment {
  /// Returns a new [OrderPayment] instance.
  OrderPayment({
    required this.method,

    required this.status,

    this.utr,

    this.collectedVia,

    this.refund,
  });

  @JsonKey(
    name: r'method',
    required: true,
    includeIfNull: false,
    unknownEnumValue: PaymentMethod.unknownDefaultOpenApi,
  )
  final PaymentMethod method;

  @JsonKey(
    name: r'status',
    required: true,
    includeIfNull: false,
    unknownEnumValue: PaymentStatus.unknownDefaultOpenApi,
  )
  final PaymentStatus status;

  @JsonKey(name: r'utr', required: false, includeIfNull: false)
  final String? utr;

  @JsonKey(
    name: r'collectedVia',
    required: false,
    includeIfNull: false,
    unknownEnumValue: CollectedVia.unknownDefaultOpenApi,
  )
  final CollectedVia? collectedVia;

  @JsonKey(name: r'refund', required: false, includeIfNull: false)
  final Refund? refund;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderPayment &&
          other.method == method &&
          other.status == status &&
          other.utr == utr &&
          other.collectedVia == collectedVia &&
          other.refund == refund;

  @override
  int get hashCode =>
      method.hashCode +
      status.hashCode +
      utr.hashCode +
      collectedVia.hashCode +
      refund.hashCode;

  factory OrderPayment.fromJson(Map<String, dynamic> json) =>
      _$OrderPaymentFromJson(json);

  Map<String, dynamic> toJson() => _$OrderPaymentToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
