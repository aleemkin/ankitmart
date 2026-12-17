import { useQueryClient } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { toast } from "sonner";
import type { DeliveryChoice, PaymentMethod } from "#shared";
import { Page, PageHeader } from "@/components/page.tsx";
import { LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { problemOf } from "@/lib/api.ts";
import { useAddresses } from "../account/queries.ts";
import { BillCard } from "../cart/CartPage.tsx";
import { cart } from "../cart/cart.ts";
import { blockerText, useCartQuote } from "../cart/cart-quote.ts";
import { useDeliveryOptions } from "../cart/queries.ts";
import { deliveryLocation } from "../location/location.ts";
import { checkPincode } from "../location/queries.ts";
import { usePlaceOrder } from "../orders/queries.ts";
import { keys, useSettings } from "../queries.ts";
import { AddressPicker } from "./steps/AddressPicker.tsx";
import { DeliveryPicker, firstChoice, isStillOffered } from "./steps/DeliveryPicker.tsx";
import { methodOffered, PaymentPicker, placeLabel } from "./steps/PaymentPicker.tsx";
import { Step } from "./steps/Step.tsx";

export function CheckoutPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const addresses = useAddresses();
  const options = useDeliveryOptions();
  const settings = useSettings();
  const placeOrder = usePlaceOrder();

  // One key for this visit to checkout: sending the order again (after a dropped connection,
  // or a double tap) returns the same order instead of placing a second one.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [addressId, setAddressId] = useState<string>();
  const [delivery, setDelivery] = useState<DeliveryChoice>();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>();

  const address = addresses.data?.items.find((a) => a.id === addressId);
  const { items, quote } = useCartQuote(address?.pincode, delivery?.type ?? "slot");

  // Defaults: the default address, the first slot, and UPI when the shop takes it.
  useEffect(() => {
    if (addressId || !addresses.data) return;
    const first = addresses.data.items.find((a) => a.isDefault) ?? addresses.data.items[0];
    if (first) setAddressId(first.id);
  }, [addresses.data, addressId]);

  useEffect(() => {
    if (!options.data) return;
    if (delivery && isStillOffered(delivery, options.data)) return;
    setDelivery(firstChoice(options.data));
  }, [options.data, delivery]);

  useEffect(() => {
    if (!settings.data) return;
    if (paymentMethod && methodOffered(paymentMethod, settings.data)) return;
    setPaymentMethod(
      methodOffered("upi", settings.data) ? "upi" : settings.data.codEnabled ? "cod" : undefined,
    );
  }, [settings.data, paymentMethod]);

  // The shop then shows products for the address the customer is ordering to.
  useEffect(() => {
    if (!address || deliveryLocation.get()?.pincode === address.pincode) return;
    checkPincode(address.pincode)
      .then((result) => {
        if (result.serviceable)
          deliveryLocation.set({ pincode: address.pincode, area: result.area ?? "" });
      })
      .catch(() => {});
  }, [address]);

  if (items.length === 0 && !placeOrder.isSuccess) return <Navigate to="/cart" replace />;
  if (addresses.isPending || options.isPending || settings.isPending) return <PageSpinner />;
  if (addresses.isError)
    return <LoadError error={addresses.error} onRetry={() => void addresses.refetch()} />;
  if (options.isError)
    return <LoadError error={options.error} onRetry={() => void options.refetch()} />;
  if (settings.isError)
    return <LoadError error={settings.error} onRetry={() => void settings.refetch()} />;

  const data = quote.data;
  // Wait only while the prices shown are for another choice (such as just after picking
  // Express). Background refreshes don't block the button: the API checks everything again.
  const ready = Boolean(
    address && delivery && paymentMethod && data?.canOrder && !quote.isPlaceholderData,
  );

  const submit = () => {
    if (!address || !delivery || !paymentMethod) return;
    placeOrder.mutate(
      {
        idempotencyKey,
        addressId: address.id,
        items: items.map(({ productId, variantId, qty }) => ({ productId, variantId, qty })),
        delivery,
        paymentMethod,
      },
      {
        onSuccess: (order) => {
          cart.clear();
          navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } });
        },
        onError: (error) => {
          const problem = problemOf(error);
          toast.error(problem.message);
          // Show what changed: stock and prices, slots, or the shop's switches.
          void client.invalidateQueries({ queryKey: ["quote"] });
          if (problem.code === "SLOT_UNAVAILABLE" || problem.code === "EXPRESS_UNAVAILABLE") {
            setDelivery(undefined);
            void client.invalidateQueries({ queryKey: keys.slots });
          }
          if (
            problem.code === "STORE_CLOSED" ||
            problem.code === "PAYMENT_METHOD_UNAVAILABLE" ||
            problem.code === "EXPRESS_UNAVAILABLE"
          ) {
            void client.invalidateQueries({ queryKey: keys.settings });
          }
        },
      },
    );
  };

  return (
    <Page className="pb-28 md:pb-6">
      <PageHeader title="Checkout" back="/cart" />
      <div className="grid gap-6 md:grid-cols-[1fr_22rem] md:items-start">
        <div className="grid gap-6">
          <Step number={1} title="Deliver to">
            <AddressPicker
              addresses={addresses.data.items}
              value={addressId}
              onChange={setAddressId}
            />
          </Step>
          <Step number={2} title="Delivery time">
            <DeliveryPicker options={options.data} value={delivery} onChange={setDelivery} />
          </Step>
          <Step number={3} title="Payment">
            <PaymentPicker
              settings={settings.data}
              value={paymentMethod}
              onChange={setPaymentMethod}
            />
          </Step>
        </div>

        <aside className="grid gap-3 md:sticky md:top-20">
          {data &&
            address &&
            data.blockers.map((blocker) => (
              <Notice key={blocker} tone="warning" icon={TriangleAlert}>
                {blockerText(blocker, data, address.pincode)}
                {blocker === "items_need_attention" && (
                  <>
                    {" "}
                    <Link to="/cart" className="font-semibold underline">
                      Review cart
                    </Link>
                  </>
                )}
              </Notice>
            ))}
          {quote.isError && <LoadError error={quote.error} onRetry={() => void quote.refetch()} />}
          <BillCard quote={data} loading={!data} />
          <Button
            size="lg"
            className="hidden w-full md:flex"
            disabled={!ready || placeOrder.isPending}
            onClick={submit}
          >
            {placeOrder.isPending ? "Placing your order…" : placeLabel(paymentMethod, data?.total)}
          </Button>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
        <Button
          size="lg"
          className="w-full"
          disabled={!ready || placeOrder.isPending}
          onClick={submit}
        >
          {placeOrder.isPending ? "Placing your order…" : placeLabel(paymentMethod, data?.total)}
        </Button>
      </div>
    </Page>
  );
}
