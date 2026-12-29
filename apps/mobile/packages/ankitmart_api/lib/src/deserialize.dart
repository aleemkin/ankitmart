import 'package:ankitmart_api/src/model/access_token.dart';
import 'package:ankitmart_api/src/model/account_deletion_status.dart';
import 'package:ankitmart_api/src/model/address.dart';
import 'package:ankitmart_api/src/model/address_input.dart';
import 'package:ankitmart_api/src/model/address_list.dart';
import 'package:ankitmart_api/src/model/addresses_id_patch_request.dart';
import 'package:ankitmart_api/src/model/admin_location_body.dart';
import 'package:ankitmart_api/src/model/admin_login_body.dart';
import 'package:ankitmart_api/src/model/admin_notification.dart';
import 'package:ankitmart_api/src/model/admin_notification_list.dart';
import 'package:ankitmart_api/src/model/admin_order.dart';
import 'package:ankitmart_api/src/model/admin_order_customer.dart';
import 'package:ankitmart_api/src/model/admin_order_list.dart';
import 'package:ankitmart_api/src/model/admin_order_page.dart';
import 'package:ankitmart_api/src/model/admin_product.dart';
import 'package:ankitmart_api/src/model/admin_product_page.dart';
import 'package:ankitmart_api/src/model/admin_session.dart';
import 'package:ankitmart_api/src/model/admin_session_admin.dart';
import 'package:ankitmart_api/src/model/admin_status_body.dart';
import 'package:ankitmart_api/src/model/api_error.dart';
import 'package:ankitmart_api/src/model/api_error_error.dart';
import 'package:ankitmart_api/src/model/banner.dart';
import 'package:ankitmart_api/src/model/banner_input.dart';
import 'package:ankitmart_api/src/model/banner_list.dart';
import 'package:ankitmart_api/src/model/cancel_order_body.dart';
import 'package:ankitmart_api/src/model/cart_item_input.dart';
import 'package:ankitmart_api/src/model/cart_line.dart';
import 'package:ankitmart_api/src/model/cart_quote.dart';
import 'package:ankitmart_api/src/model/cart_quote_body.dart';
import 'package:ankitmart_api/src/model/category.dart';
import 'package:ankitmart_api/src/model/category_input.dart';
import 'package:ankitmart_api/src/model/category_list.dart';
import 'package:ankitmart_api/src/model/collect_payment_body.dart';
import 'package:ankitmart_api/src/model/create_pincode_body.dart';
import 'package:ankitmart_api/src/model/customer.dart';
import 'package:ankitmart_api/src/model/customer_page.dart';
import 'package:ankitmart_api/src/model/deliver_body.dart';
import 'package:ankitmart_api/src/model/delivery_choice.dart';
import 'package:ankitmart_api/src/model/delivery_day.dart';
import 'package:ankitmart_api/src/model/delivery_day_slots_inner.dart';
import 'package:ankitmart_api/src/model/delivery_options.dart';
import 'package:ankitmart_api/src/model/delivery_options_express.dart';
import 'package:ankitmart_api/src/model/fcm_token_body.dart';
import 'package:ankitmart_api/src/model/field_issue.dart';
import 'package:ankitmart_api/src/model/firebase_login_body.dart';
import 'package:ankitmart_api/src/model/health.dart';
import 'package:ankitmart_api/src/model/image_ref.dart';
import 'package:ankitmart_api/src/model/lat_lng.dart';
import 'package:ankitmart_api/src/model/location_update_result.dart';
import 'package:ankitmart_api/src/model/me.dart';
import 'package:ankitmart_api/src/model/ok.dart';
import 'package:ankitmart_api/src/model/order.dart';
import 'package:ankitmart_api/src/model/order_address.dart';
import 'package:ankitmart_api/src/model/order_amounts.dart';
import 'package:ankitmart_api/src/model/order_delivery.dart';
import 'package:ankitmart_api/src/model/order_delivery_slot.dart';
import 'package:ankitmart_api/src/model/order_item.dart';
import 'package:ankitmart_api/src/model/order_page.dart';
import 'package:ankitmart_api/src/model/order_payment.dart';
import 'package:ankitmart_api/src/model/pincode.dart';
import 'package:ankitmart_api/src/model/pincode_check.dart';
import 'package:ankitmart_api/src/model/pincode_list.dart';
import 'package:ankitmart_api/src/model/place_order_body.dart';
import 'package:ankitmart_api/src/model/product.dart';
import 'package:ankitmart_api/src/model/product_image.dart';
import 'package:ankitmart_api/src/model/product_input.dart';
import 'package:ankitmart_api/src/model/product_page.dart';
import 'package:ankitmart_api/src/model/refund.dart';
import 'package:ankitmart_api/src/model/refund_done_body.dart';
import 'package:ankitmart_api/src/model/served_area.dart';
import 'package:ankitmart_api/src/model/served_area_list.dart';
import 'package:ankitmart_api/src/model/session_body.dart';
import 'package:ankitmart_api/src/model/settings.dart';
import 'package:ankitmart_api/src/model/slot.dart';
import 'package:ankitmart_api/src/model/slot_input.dart';
import 'package:ankitmart_api/src/model/slot_list.dart';
import 'package:ankitmart_api/src/model/status_change.dart';
import 'package:ankitmart_api/src/model/stock_adjust_body.dart';
import 'package:ankitmart_api/src/model/stock_result.dart';
import 'package:ankitmart_api/src/model/submit_payment_body.dart';
import 'package:ankitmart_api/src/model/todays_deliveries.dart';
import 'package:ankitmart_api/src/model/tracking.dart';
import 'package:ankitmart_api/src/model/update_customer_body.dart';
import 'package:ankitmart_api/src/model/update_me_body.dart';
import 'package:ankitmart_api/src/model/update_pincode_body.dart';
import 'package:ankitmart_api/src/model/update_settings_body.dart';
import 'package:ankitmart_api/src/model/upload_result.dart';
import 'package:ankitmart_api/src/model/user_session.dart';
import 'package:ankitmart_api/src/model/variant.dart';
import 'package:ankitmart_api/src/model/variant_input.dart';

final _regList = RegExp(r'^List<(.*)>$');
final _regSet = RegExp(r'^Set<(.*)>$');
final _regMap = RegExp(r'^Map<String,(.*)>$');

ReturnType deserialize<ReturnType, BaseType>(
  dynamic value,
  String targetType, {
  bool growable = true,
}) {
  switch (targetType) {
    case 'String':
      return '$value' as ReturnType;
    case 'int':
      return (value is int ? value : int.parse('$value')) as ReturnType;
    case 'bool':
      if (value is bool) {
        return value as ReturnType;
      }
      final valueString = '$value'.toLowerCase();
      return (valueString == 'true' || valueString == '1') as ReturnType;
    case 'double':
      return (value is double ? value : double.parse('$value')) as ReturnType;
    case 'AccessToken':
      return AccessToken.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'AccountDeletionStatus':
      return AccountDeletionStatus.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Address':
      return Address.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'AddressInput':
      return AddressInput.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'AddressList':
      return AddressList.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'AddressesIdPatchRequest':
      return AddressesIdPatchRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminLocationBody':
      return AdminLocationBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminLoginBody':
      return AdminLoginBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminNotification':
      return AdminNotification.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminNotificationList':
      return AdminNotificationList.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminNotificationType':
    case 'AdminOrder':
      return AdminOrder.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'AdminOrderCustomer':
      return AdminOrderCustomer.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminOrderList':
      return AdminOrderList.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminOrderPage':
      return AdminOrderPage.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminProduct':
      return AdminProduct.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'AdminProductPage':
      return AdminProductPage.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminSession':
      return AdminSession.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'AdminSessionAdmin':
      return AdminSessionAdmin.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AdminStatusBody':
      return AdminStatusBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'ApiError':
      return ApiError.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ApiErrorError':
      return ApiErrorError.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AppTheme':
    case 'Banner':
      return Banner.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'BannerInput':
      return BannerInput.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'BannerList':
      return BannerList.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'CancelOrderBody':
      return CancelOrderBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CartItemInput':
      return CartItemInput.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CartLine':
      return CartLine.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'CartLineProblem':
    case 'CartQuote':
      return CartQuote.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'CartQuoteBody':
      return CartQuoteBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Category':
      return Category.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'CategoryInput':
      return CategoryInput.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CategoryList':
      return CategoryList.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ClientKind':
    case 'CollectPaymentBody':
      return CollectPaymentBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CollectedVia':
    case 'CreatePincodeBody':
      return CreatePincodeBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Customer':
      return Customer.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'CustomerPage':
      return CustomerPage.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'DeliverBody':
      return DeliverBody.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'DeliveryChoice':
      return DeliveryChoice.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DeliveryDay':
      return DeliveryDay.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'DeliveryDaySlotsInner':
      return DeliveryDaySlotsInner.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DeliveryOptions':
      return DeliveryOptions.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DeliveryOptionsExpress':
      return DeliveryOptionsExpress.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DeliveryType':
    case 'ErrorCode':
    case 'FcmTokenBody':
      return FcmTokenBody.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'FieldIssue':
      return FieldIssue.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'FirebaseLoginBody':
      return FirebaseLoginBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Health':
      return Health.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ImageRef':
      return ImageRef.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'LatLng':
      return LatLng.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'LocationUpdateResult':
      return LocationUpdateResult.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Me':
      return Me.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'Ok':
      return Ok.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'Order':
      return Order.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'OrderAddress':
      return OrderAddress.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'OrderAmounts':
      return OrderAmounts.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'OrderDelivery':
      return OrderDelivery.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'OrderDeliverySlot':
      return OrderDeliverySlot.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'OrderItem':
      return OrderItem.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'OrderPage':
      return OrderPage.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'OrderPayment':
      return OrderPayment.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'OrderStatus':
    case 'PaymentMethod':
    case 'PaymentStatus':
    case 'Pincode':
      return Pincode.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'PincodeCheck':
      return PincodeCheck.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'PincodeList':
      return PincodeList.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'PlaceOrderBody':
      return PlaceOrderBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Product':
      return Product.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ProductImage':
      return ProductImage.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ProductInput':
      return ProductInput.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ProductPage':
      return ProductPage.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'QuoteBlocker':
    case 'Refund':
      return Refund.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'RefundDoneBody':
      return RefundDoneBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'RefundStatus':
    case 'ServedArea':
      return ServedArea.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ServedAreaList':
      return ServedAreaList.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'SessionBody':
      return SessionBody.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'Settings':
      return Settings.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'Slot':
      return Slot.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'SlotInput':
      return SlotInput.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'SlotList':
      return SlotList.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'StatusChange':
      return StatusChange.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'StockAdjustBody':
      return StockAdjustBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'StockResult':
      return StockResult.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'SubmitPaymentBody':
      return SubmitPaymentBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'TodaysDeliveries':
      return TodaysDeliveries.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Tracking':
      return Tracking.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'UpdateCustomerBody':
      return UpdateCustomerBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'UpdateMeBody':
      return UpdateMeBody.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'UpdatePincodeBody':
      return UpdatePincodeBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'UpdateSettingsBody':
      return UpdateSettingsBody.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'UploadKind':
    case 'UploadResult':
      return UploadResult.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'UserSession':
      return UserSession.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'Variant':
      return Variant.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'VariantInput':
      return VariantInput.fromJson(value as Map<String, dynamic>) as ReturnType;
    default:
      RegExpMatch? match;

      if (value is List && (match = _regList.firstMatch(targetType)) != null) {
        targetType = match![1]!; // ignore: parameter_assignments
        return value
                .map<BaseType>(
                  (dynamic v) => deserialize<BaseType, BaseType>(
                    v,
                    targetType,
                    growable: growable,
                  ),
                )
                .toList(growable: growable)
            as ReturnType;
      }
      if (value is Set && (match = _regSet.firstMatch(targetType)) != null) {
        targetType = match![1]!; // ignore: parameter_assignments
        return value
                .map<BaseType>(
                  (dynamic v) => deserialize<BaseType, BaseType>(
                    v,
                    targetType,
                    growable: growable,
                  ),
                )
                .toSet()
            as ReturnType;
      }
      if (value is Map && (match = _regMap.firstMatch(targetType)) != null) {
        targetType = match![1]!.trim(); // ignore: parameter_assignments
        return Map<String, BaseType>.fromIterables(
          value.keys as Iterable<String>,
          value.values.map(
            (dynamic v) => deserialize<BaseType, BaseType>(
              v,
              targetType,
              growable: growable,
            ),
          ),
        ) as ReturnType;
      }
      break;
  }
  throw Exception('Cannot deserialize');
}
