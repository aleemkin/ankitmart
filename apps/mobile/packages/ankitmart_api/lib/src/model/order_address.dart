//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_address.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderAddress {
  /// Returns a new [OrderAddress] instance.
  OrderAddress({
    required this.name,

    required this.phone,

    required this.line1,

    this.landmark,

    required this.pincode,

    required this.location,
  });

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

  @JsonKey(name: r'location', required: true, includeIfNull: true)
  final LatLng? location;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderAddress &&
          other.name == name &&
          other.phone == phone &&
          other.line1 == line1 &&
          other.landmark == landmark &&
          other.pincode == pincode &&
          other.location == location;

  @override
  int get hashCode =>
      name.hashCode +
      phone.hashCode +
      line1.hashCode +
      landmark.hashCode +
      pincode.hashCode +
      (location == null ? 0 : location.hashCode);

  factory OrderAddress.fromJson(Map<String, dynamic> json) =>
      _$OrderAddressFromJson(json);

  Map<String, dynamic> toJson() => _$OrderAddressToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
