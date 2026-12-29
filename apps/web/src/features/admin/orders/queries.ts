import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminOrder,
  AdminOrderList,
  AdminOrderPage,
  AdminStatusBody,
  CollectedVia,
  CollectPaymentBody,
  OrderStatus,
  TodaysDeliveries,
} from "#shared";
import { ApiProblem, adminApi, problemOf } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { adminKeys, useRefresh } from "../queries.ts";

export const useTodaysDeliveries = () =>
  useQuery({
    queryKey: adminKeys.today,
    queryFn: () => adminApi.get<TodaysDeliveries>("/admin/deliveries/today"),
    refetchInterval: 30_000,
  });

export const useAdminOrders = (filter: {
  status?: OrderStatus | undefined;
  date?: string | undefined;
  deliveredOn?: string | undefined;
  q?: string | undefined;
}) =>
  usePagedQuery(
    adminKeys.orders(filter),
    (page) => adminApi.get<AdminOrderPage>("/admin/orders", { ...filter, page }),
    { refetchInterval: 60_000 },
  );

export const useAdminOrder = (id: string) =>
  useQuery({
    queryKey: adminKeys.order(id),
    queryFn: () => adminApi.get<AdminOrder>(`/admin/orders/${id}`),
    refetchInterval: 30_000,
  });

export const useRefunds = () =>
  useQuery({
    queryKey: adminKeys.refunds,
    queryFn: () => adminApi.get<AdminOrderList>("/admin/refunds"),
    refetchInterval: 30_000,
  });

/** Delivered orders whose UPI payment is still to check, or wasn't found and isn't paid yet. */
export const useUnsettledPayments = () =>
  useQuery({
    queryKey: adminKeys.unsettled,
    queryFn: () => adminApi.get<AdminOrderList>("/admin/payments/unsettled"),
    refetchInterval: 30_000,
  });

const UNCONFIRMED =
  "We couldn't confirm that it was saved. Check your internet, then look at the order before you tap again.";

/**
 * Every order action returns the updated order; the lists refresh around it. When the answer gets
 * lost, the order itself says whether the action worked (`isDone`): told only to try again, the
 * admin would take the next step by mistake, as its button is in the same place.
 */
function useOrderAction<T extends { id: string }>(
  run: (vars: T) => Promise<AdminOrder>,
  isDone: (order: AdminOrder, vars: T) => boolean,
) {
  const client = useQueryClient();
  const refresh = useRefresh();
  const lists = [
    ["admin", "orders"],
    adminKeys.today,
    adminKeys.refunds,
    adminKeys.unsettled,
    // A notice goes once its work is done.
    adminKeys.notifications,
  ];
  return useMutation({
    mutationFn: async (vars: T) => {
      try {
        return await run(vars);
      } catch (error) {
        const { status } = problemOf(error);
        if (status !== 0 && status < 502) throw error;
        const now = await adminApi.get<AdminOrder>(`/admin/orders/${vars.id}`).catch(() => null);
        if (!now) throw new ApiProblem(status, "NETWORK", UNCONFIRMED);
        if (isDone(now, vars)) return now;
        throw error;
      }
    },
    onSuccess: (order) => {
      client.setQueryData(adminKeys.order(order.id), order);
      void refresh(...lists);
    },
    // Refused, most likely because the order has changed since it was loaded: show it as it is now.
    onError: () => void refresh(["admin", "order"], ...lists),
  });
}

export const useSetOrderStatus = () =>
  useOrderAction(
    ({ id, ...body }: AdminStatusBody & { id: string }) =>
      adminApi.patch<AdminOrder>(`/admin/orders/${id}/status`, body),
    (order, { status }) => order.status === status,
  );

export const useDeliverOrder = () =>
  useOrderAction(
    ({ id, collectedVia }: { id: string; collectedVia?: CollectedVia | undefined }) =>
      adminApi.post<AdminOrder>(
        `/admin/orders/${id}/deliver`,
        collectedVia ? { collectedVia } : {},
      ),
    ({ status, payment }, { collectedVia }) =>
      status === "delivered" && payment.collectedVia === collectedVia,
  );

export const useVerifyPayment = () =>
  useOrderAction(
    ({ id }: { id: string }) => adminApi.post<AdminOrder>(`/admin/orders/${id}/payment/verify`),
    ({ payment }) => payment.status === "verified",
  );

export const useRejectPayment = () =>
  useOrderAction(
    ({ id }: { id: string }) => adminApi.post<AdminOrder>(`/admin/orders/${id}/payment/reject`),
    ({ payment }) => payment.status === "rejected",
  );

/** Money collected after delivery, when the UPI payment turned out not to have arrived. */
export const useCollectPayment = () =>
  useOrderAction(
    ({ id, ...body }: CollectPaymentBody & { id: string }) =>
      adminApi.post<AdminOrder>(`/admin/orders/${id}/payment/collect`, body),
    ({ payment }, { collectedVia }) => payment.collectedVia === collectedVia,
  );

export const useMarkRefunded = () =>
  useOrderAction(
    ({ id, note }: { id: string; note?: string | undefined }) =>
      adminApi.post<AdminOrder>(`/admin/orders/${id}/refund`, note ? { note } : {}),
    ({ payment }) => payment.refund?.status === "done",
  );
