// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pincode_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PincodeList _$PincodeListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PincodeList', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items']);
      final val = PincodeList(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => Pincode.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PincodeListToJson(PincodeList instance) =>
    <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
