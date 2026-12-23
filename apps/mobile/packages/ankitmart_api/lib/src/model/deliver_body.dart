//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/collected_via.dart';
import 'package:json_annotation/json_annotation.dart';

part 'deliver_body.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DeliverBody {
  /// Returns a new [DeliverBody] instance.
  DeliverBody({this.collectedVia});

  @JsonKey(
    name: r'collectedVia',
    required: false,
    includeIfNull: false,
    unknownEnumValue: CollectedVia.unknownDefaultOpenApi,
  )
  final CollectedVia? collectedVia;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DeliverBody && other.collectedVia == collectedVia;

  @override
  int get hashCode => collectedVia.hashCode;

  factory DeliverBody.fromJson(Map<String, dynamic> json) =>
      _$DeliverBodyFromJson(json);

  Map<String, dynamic> toJson() => _$DeliverBodyToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
