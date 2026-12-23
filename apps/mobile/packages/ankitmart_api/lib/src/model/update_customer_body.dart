//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_customer_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateCustomerBody {
  /// Returns a new [UpdateCustomerBody] instance.
  UpdateCustomerBody({required this.isBlocked});

  @JsonKey(name: r'isBlocked', required: true, includeIfNull: false)
  final bool isBlocked;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UpdateCustomerBody && other.isBlocked == isBlocked;

  @override
  int get hashCode => isBlocked.hashCode;

  factory UpdateCustomerBody.fromJson(Map<String, dynamic> json) =>
      _$UpdateCustomerBodyFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateCustomerBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
