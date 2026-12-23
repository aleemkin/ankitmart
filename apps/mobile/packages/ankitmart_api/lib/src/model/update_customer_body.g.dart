// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_customer_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateCustomerBody _$UpdateCustomerBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateCustomerBody', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['isBlocked']);
      final val = UpdateCustomerBody(
        isBlocked: $checkedConvert('isBlocked', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$UpdateCustomerBodyToJson(UpdateCustomerBody instance) =>
    <String, dynamic>{'isBlocked': instance.isBlocked};
