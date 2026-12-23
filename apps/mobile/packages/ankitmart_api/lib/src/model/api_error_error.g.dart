// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'api_error_error.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ApiErrorError _$ApiErrorErrorFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ApiErrorError', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['code', 'message']);
      final val = ApiErrorError(
        code: $checkedConvert(
          'code',
          (v) => $enumDecode(
            _$ErrorCodeEnumMap,
            v,
            unknownValue: ErrorCode.unknownDefaultOpenApi,
          ),
        ),
        message: $checkedConvert('message', (v) => v as String),
        issues: $checkedConvert(
          'issues',
          (v) => (v as List<dynamic>?)
              ?.map((e) => FieldIssue.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$ApiErrorErrorToJson(ApiErrorError instance) =>
    <String, dynamic>{
      'code': _$ErrorCodeEnumMap[instance.code]!,
      'message': instance.message,
      'issues': ?instance.issues?.map((e) => e.toJson()).toList(),
    };

const _$ErrorCodeEnumMap = {
  ErrorCode.BAD_REQUEST: 'BAD_REQUEST',
  ErrorCode.VALIDATION_FAILED: 'VALIDATION_FAILED',
  ErrorCode.INVALID_JSON: 'INVALID_JSON',
  ErrorCode.PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  ErrorCode.RATE_LIMITED: 'RATE_LIMITED',
  ErrorCode.NOT_FOUND: 'NOT_FOUND',
  ErrorCode.CONFLICT: 'CONFLICT',
  ErrorCode.INTERNAL: 'INTERNAL',
  ErrorCode.UNAUTHORIZED: 'UNAUTHORIZED',
  ErrorCode.FORBIDDEN: 'FORBIDDEN',
  ErrorCode.ACCOUNT_BLOCKED: 'ACCOUNT_BLOCKED',
  ErrorCode.STORE_CLOSED: 'STORE_CLOSED',
  ErrorCode.PINCODE_NOT_SERVED: 'PINCODE_NOT_SERVED',
  ErrorCode.ITEM_UNAVAILABLE: 'ITEM_UNAVAILABLE',
  ErrorCode.OUT_OF_STOCK: 'OUT_OF_STOCK',
  ErrorCode.BELOW_MIN_ORDER: 'BELOW_MIN_ORDER',
  ErrorCode.SLOT_UNAVAILABLE: 'SLOT_UNAVAILABLE',
  ErrorCode.EXPRESS_UNAVAILABLE: 'EXPRESS_UNAVAILABLE',
  ErrorCode.PAYMENT_METHOD_UNAVAILABLE: 'PAYMENT_METHOD_UNAVAILABLE',
  ErrorCode.INVALID_STATE: 'INVALID_STATE',
  ErrorCode.UTR_ALREADY_USED: 'UTR_ALREADY_USED',
  ErrorCode.ACCOUNT_DELETION_BLOCKED: 'ACCOUNT_DELETION_BLOCKED',
  ErrorCode.SHARING_ELSEWHERE: 'SHARING_ELSEWHERE',
  ErrorCode.unknownDefaultOpenApi: 'unknown_default_open_api',
};
