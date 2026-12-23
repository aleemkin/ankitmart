//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/delivery_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'delivery_choice.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeliveryChoice {
  /// Returns a new [DeliveryChoice] instance.
  DeliveryChoice({required this.type, this.slotId, this.date});

  @JsonKey(
    name: r'type',
    required: true,
    includeIfNull: false,
    unknownEnumValue: DeliveryType.unknownDefaultOpenApi,
  )
  final DeliveryType type;

  @JsonKey(name: r'slotId', required: false, includeIfNull: false)
  final String? slotId;

  @JsonKey(name: r'date', required: false, includeIfNull: false)
  final String? date;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeliveryChoice &&
          other.type == type &&
          other.slotId == slotId &&
          other.date == date;

  @override
  int get hashCode => type.hashCode + slotId.hashCode + date.hashCode;

  factory DeliveryChoice.fromJson(Map<String, dynamic> json) =>
      _$DeliveryChoiceFromJson(json);

  Map<String, dynamic> toJson() => _$DeliveryChoiceToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
