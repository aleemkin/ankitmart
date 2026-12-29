import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:dio/dio.dart';
import 'package:get/get.dart' hide Response;

import '../../../core/api/api.dart';

/// Everything the admin can do to an order. The API answers with the order as it is afterwards, and
/// the open pages take it from [changed]. Throws an [ApiProblem], after telling the pages to load
/// again: most likely the order had changed since they did.
///
/// When the answer gets lost, the order itself says whether the action worked. Told only to try
/// again, the admin would take the next step by mistake, as its button is in the same place.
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
        id,
        (order) => order.status.value == status.value,
      );

  /// [via] is how the money was collected at the door; null when the customer sent a UTR.
  static Future<AdminOrder> deliver(String id, CollectedVia? via) => _run(
    () => _api.adminOrdersIdDeliverPost(
      id: id,
      deliverBody: DeliverBody(collectedVia: via),
    ),
    id,
    (order) => order.status == OrderStatus.delivered && order.payment.collectedVia == via,
  );

  static Future<AdminOrder> verifyPayment(String id) =>
      _run(() => _api.adminOrdersIdPaymentVerifyPost(id: id), id, _payment(PaymentStatus.verified));

  static Future<AdminOrder> rejectPayment(String id) =>
      _run(() => _api.adminOrdersIdPaymentRejectPost(id: id), id, _payment(PaymentStatus.rejected));

  /// Money the customer paid after the delivery, when their UPI payment wasn't found.
  static Future<AdminOrder> collect(String id, CollectedVia via) => _run(
    () => _api.adminOrdersIdPaymentCollectPost(
      id: id,
      collectPaymentBody: CollectPaymentBody(collectedVia: via),
    ),
    id,
    (order) => order.payment.collectedVia == via,
  );

  static Future<AdminOrder> refundSent(String id, String? note) => _run(
    () => _api.adminOrdersIdRefundPost(
      id: id,
      refundDoneBody: RefundDoneBody(note: note),
    ),
    id,
    (order) => order.payment.refund?.status == RefundStatus.done,
  );

  static bool Function(AdminOrder) _payment(PaymentStatus status) =>
      (order) => order.payment.status == status;

  static Future<AdminOrder> _run(
    Future<Response<AdminOrder>> Function() request,
    String id,
    bool Function(AdminOrder) isDone,
  ) async {
    try {
      final order = await _confirmed(request, id, isDone);
      changed.value = order;
      return order;
    } on ApiProblem {
      refused.value++;
      rethrow;
    }
  }

  static Future<AdminOrder> _confirmed(
    Future<Response<AdminOrder>> Function() request,
    String id,
    bool Function(AdminOrder) isDone,
  ) async {
    try {
      return await call(request);
    } on ApiProblem catch (problem) {
      if (!problem.isOffline && problem.status < 502) rethrow;
      final AdminOrder now;
      try {
        now = await call(() => _api.adminOrdersIdGet(id: id));
      } on ApiProblem {
        throw const ApiProblem(
          "We couldn't confirm that it was saved. Check your internet, then look at the order "
          'before you tap again.',
        );
      }
      if (isDone(now)) return now;
      rethrow;
    }
  }
}
