//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'submit_payment_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SubmitPaymentBody {
  /// Returns a new [SubmitPaymentBody] instance.
  SubmitPaymentBody({required this.utr});

  @JsonKey(name: r'utr', required: true, includeIfNull: false)
  final String utr;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is SubmitPaymentBody && other.utr == utr;

  @override
  int get hashCode => utr.hashCode;

  factory SubmitPaymentBody.fromJson(Map<String, dynamic> json) =>
      _$SubmitPaymentBodyFromJson(json);

  Map<String, dynamic> toJson() => _$SubmitPaymentBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
