//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:json_annotation/json_annotation.dart';

part 'address.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class Address {
  /// Returns a new [Address] instance.
  Address({
    required this.id,

    required this.label,

    required this.name,

    required this.phone,

    required this.line1,

    this.landmark,

    required this.pincode,

    required this.location,

    required this.isDefault,
  });

  @JsonKey(name: r'id', required: true, includeIfNull: false)
  final String id;

  @JsonKey(name: r'label', required: true, includeIfNull: false)
  final String label;

  @JsonKey(name: r'name', required: true, includeIfNull: false)
  final String name;

  @JsonKey(name: r'phone', required: true, includeIfNull: false)
  final String phone;

  @JsonKey(name: r'line1', required: true, includeIfNull: false)
  final String line1;

  @JsonKey(name: r'landmark', required: false, includeIfNull: false)
  final String? landmark;

  @JsonKey(name: r'pincode', required: true, includeIfNull: false)
  final String pincode;

  @JsonKey(name: r'location', required: true, includeIfNull: false)
  final LatLng location;

  @JsonKey(name: r'isDefault', required: true, includeIfNull: false)
  final bool isDefault;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Address &&
          other.id == id &&
          other.label == label &&
          other.name == name &&
          other.phone == phone &&
          other.line1 == line1 &&
          other.landmark == landmark &&
          other.pincode == pincode &&
          other.location == location &&
          other.isDefault == isDefault;

  @override
  int get hashCode =>
      id.hashCode +
      label.hashCode +
      name.hashCode +
      phone.hashCode +
      line1.hashCode +
      landmark.hashCode +
      pincode.hashCode +
      location.hashCode +
      isDefault.hashCode;

  factory Address.fromJson(Map<String, dynamic> json) =>
      _$AddressFromJson(json);

  Map<String, dynamic> toJson() => _$AddressToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
