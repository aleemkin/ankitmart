// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'place_order_body.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PlaceOrderBody _$PlaceOrderBodyFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PlaceOrderBody', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'idempotencyKey',
          'addressId',
          'items',
          'delivery',
          'paymentMethod',
        ],
      );
      final val = PlaceOrderBody(
        idempotencyKey: $checkedConvert('idempotencyKey', (v) => v as String),
        addressId: $checkedConvert('addressId', (v) => v as String),
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => CartItemInput.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        delivery: $checkedConvert(
          'delivery',
          (v) => DeliveryChoice.fromJson(v as Map<String, dynamic>),
        ),
        paymentMethod: $checkedConvert(
          'paymentMethod',
          (v) => $enumDecode(
            _$PaymentMethodEnumMap,
            v,
            unknownValue: PaymentMethod.unknownDefaultOpenApi,
          ),
        ),
        expectedTotal: $checkedConvert(
          'expectedTotal',
          (v) => (v as num?)?.toInt(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PlaceOrderBodyToJson(PlaceOrderBody instance) =>
    <String, dynamic>{
      'idempotencyKey': instance.idempotencyKey,
      'addressId': instance.addressId,
      'items': instance.items.map((e) => e.toJson()).toList(),
      'delivery': instance.delivery.toJson(),
      'paymentMethod': _$PaymentMethodEnumMap[instance.paymentMethod]!,
      'expectedTotal': ?instance.expectedTotal,
    };

const _$PaymentMethodEnumMap = {
  PaymentMethod.cod: 'cod',
  PaymentMethod.upi: 'upi',
  PaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};
