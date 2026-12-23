//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:json_annotation/json_annotation.dart';

part 'addresses_id_patch_request.g.dart';

@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AddressesIdPatchRequest {
  /// Returns a new [AddressesIdPatchRequest] instance.
  AddressesIdPatchRequest({
    this.label,

    this.name,

    this.phone,

    this.line1,

    this.landmark,

    this.pincode,

    this.location,

    this.isDefault,
  });

  @JsonKey(name: r'label', required: false, includeIfNull: false)
  final String? label;

  @JsonKey(name: r'name', required: false, includeIfNull: false)
  final String? name;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'line1', required: false, includeIfNull: false)
  final String? line1;

  @JsonKey(name: r'landmark', required: false, includeIfNull: false)
  final String? landmark;

  @JsonKey(name: r'pincode', required: false, includeIfNull: false)
  final String? pincode;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final LatLng? location;

  @JsonKey(name: r'isDefault', required: false, includeIfNull: false)
  final bool? isDefault;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AddressesIdPatchRequest &&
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
      label.hashCode +
      name.hashCode +
      phone.hashCode +
      line1.hashCode +
      landmark.hashCode +
      pincode.hashCode +
      location.hashCode +
      isDefault.hashCode;

  factory AddressesIdPatchRequest.fromJson(Map<String, dynamic> json) =>
      _$AddressesIdPatchRequestFromJson(json);

  Map<String, dynamic> toJson() => _$AddressesIdPatchRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
