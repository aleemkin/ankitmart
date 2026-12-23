// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'addresses_id_patch_request.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AddressesIdPatchRequest _$AddressesIdPatchRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AddressesIdPatchRequest', json, ($checkedConvert) {
  final val = AddressesIdPatchRequest(
    label: $checkedConvert('label', (v) => v as String?),
    name: $checkedConvert('name', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String?),
    line1: $checkedConvert('line1', (v) => v as String?),
    landmark: $checkedConvert('landmark', (v) => v as String?),
    pincode: $checkedConvert('pincode', (v) => v as String?),
    location: $checkedConvert(
      'location',
      (v) => v == null ? null : LatLng.fromJson(v as Map<String, dynamic>),
    ),
    isDefault: $checkedConvert('isDefault', (v) => v as bool?),
  );
  return val;
});

Map<String, dynamic> _$AddressesIdPatchRequestToJson(
  AddressesIdPatchRequest instance,
) => <String, dynamic>{
  'label': ?instance.label,
  'name': ?instance.name,
  'phone': ?instance.phone,
  'line1': ?instance.line1,
  'landmark': ?instance.landmark,
  'pincode': ?instance.pincode,
  'location': ?instance.location?.toJson(),
  'isDefault': ?instance.isDefault,
};
