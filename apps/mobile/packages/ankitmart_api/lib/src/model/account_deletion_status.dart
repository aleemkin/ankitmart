//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'account_deletion_status.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AccountDeletionStatus {
  /// Returns a new [AccountDeletionStatus] instance.
  AccountDeletionStatus({required this.allowed, this.reason});

  @JsonKey(name: r'allowed', required: true, includeIfNull: false)
  final bool allowed;

  @JsonKey(name: r'reason', required: false, includeIfNull: false)
  final String? reason;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AccountDeletionStatus &&
          other.allowed == allowed &&
          other.reason == reason;

  @override
  int get hashCode => allowed.hashCode + reason.hashCode;

  factory AccountDeletionStatus.fromJson(Map<String, dynamic> json) =>
      _$AccountDeletionStatusFromJson(json);

  Map<String, dynamic> toJson() => _$AccountDeletionStatusToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
