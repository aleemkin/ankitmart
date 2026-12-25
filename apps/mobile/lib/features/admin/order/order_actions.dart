import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart';
import 'package:get/get.dart' hide Response;

import '../../../core/api/api.dart';

/// Everything the admin can do to an order. The API answers with the order as it is afterwards, and
/// the open pages take it from [changed]. Throws an [ApiProblem], after telling the pages to load
/// again: most likely the order had changed since they did.
abstract final class OrderActions {
  static final changed = Rxn<AdminOrder>();
  static final refused = 0.obs;

  static AdminOrdersApi get _api => adminApi.adminOrders;

  static Future<AdminOrder> moveTo(String id, AdminStatusBodyStatusEnum status, {String? reason}) =>
      _run(
        () => _api.adminOrdersIdStatusPatch(
          id: id,
          adminStatusBody: AdminStatusBody(status: status, reason: reason),
        ),
      );

  /// [via] is how the money was collected at the door; null when the customer sent a UTR.
  static Future<AdminOrder> deliver(String id, CollectedVia? via) => _run(
    () => _api.adminOrdersIdDeliverPost(
      id: id,
      deliverBody: DeliverBody(collectedVia: via),
    ),
  );

  static Future<AdminOrder> verifyPayment(String id) =>
      _run(() => _api.adminOrdersIdPaymentVerifyPost(id: id));

  static Future<AdminOrder> rejectPayment(String id) =>
      _run(() => _api.adminOrdersIdPaymentRejectPost(id: id));

  /// Money the customer paid after the delivery, when their UPI payment wasn't found.
  static Future<AdminOrder> collect(String id, CollectedVia via) => _run(
    () => _api.adminOrdersIdPaymentCollectPost(
      id: id,
      collectPaymentBody: CollectPaymentBody(collectedVia: via),
    ),
  );

  static Future<AdminOrder> refundSent(String id, String? note) => _run(
    () => _api.adminOrdersIdRefundPost(
      id: id,
      refundDoneBody: RefundDoneBody(note: note),
    ),
  );

  static Future<AdminOrder> _run(Future<Response<AdminOrder>> Function() request) async {
    try {
      final order = await call(request);
      changed.value = order;
      return order;
    } on ApiProblem {
      refused.value++;
      rethrow;
    }
  }
}
