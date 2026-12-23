//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/refund_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'refund.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Refund {
  /// Returns a new [Refund] instance.
  Refund({required this.status, this.doneAt, this.note});

  @JsonKey(
    name: r'status',
    required: true,
    includeIfNull: false,
    unknownEnumValue: RefundStatus.unknownDefaultOpenApi,
  )
  final RefundStatus status;

  @JsonKey(name: r'doneAt', required: false, includeIfNull: false)
  final DateTime? doneAt;

  @JsonKey(name: r'note', required: false, includeIfNull: false)
  final String? note;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Refund &&
          other.status == status &&
          other.doneAt == doneAt &&
          other.note == note;

  @override
  int get hashCode => status.hashCode + doneAt.hashCode + note.hashCode;

  factory Refund.fromJson(Map<String, dynamic> json) => _$RefundFromJson(json);

  Map<String, dynamic> toJson() => _$RefundToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
