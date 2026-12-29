import { useQueryClient } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { toast } from "sonner";
import { Page, PageHeader } from "@/components/page.tsx";
import { LoadError, Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useAddresses } from "../account/queries.ts";
import { BillCard } from "../cart/BillCard.tsx";
import { blockerText, useCartQuote } from "../cart/cart-quote.ts";
import { useDeliveryOptions } from "../cart/queries.ts";
import { deliveryLocation } from "../location/location.ts";
import { checkPincode } from "../location/queries.ts";
import { keys, useMe, useSettings } from "../queries.ts";
import { useAddressChoice, useDeliveryChoice, usePaymentChoice } from "./choices.ts";
import { AddressPicker } from "./steps/AddressPicker.tsx";
import { DeliveryPicker, firstChoice } from "./steps/DeliveryPicker.tsx";
import { PaymentPicker, placeLabel } from "./steps/PaymentPicker.tsx";
import { Step } from "./steps/Step.tsx";
import { useSubmitOrder } from "./submit-order.ts";
import { UnansweredOrder } from "./UnansweredOrder.tsx";

export function CheckoutPage() {
  const me = useMe();
  const addresses = useAddresses();
  const options = useDeliveryOptions();
  const settings = useSettings();
  const { delivery, choiceGone, chooseDelivery, dropChoice } = useDeliveryChoice(options.data);
  const { paymentMethod, methodGone, choosePayment } = usePaymentChoice(settings.data);
  const order = useSubmitOrder(me.data?.id, dropChoice);

  // An address just added from here comes back chosen.
  const added = (useLocation().state as { addressId?: string } | null)?.addressId;
  const { address, addressGone, chooseAddress } = useAddressChoice(addresses.data?.items, added);
  // Without any address yet, the bill is for the area the customer shops in.
  const shopPincode = deliveryLocation.use()?.pincode;
  const pincode =
    address?.pincode ?? (addresses.data?.items.length === 0 ? shopPincode : undefined);
  const { items, quote } = useCartQuote(pincode, delivery?.type ?? "slot");

  // The shop then shows products for the address the customer is ordering to.
  useEffect(() => {
    if (!address || deliveryLocation.get()?.pincode === address.pincode) return;
    checkPincode(address.pincode)
      .then((result) => {
        if (!result.serviceable) return;
        const area = result.area ?? "";
        deliveryLocation.set({ pincode: address.pincode, area });
        const place = [area, address.pincode].filter(Boolean).join(", ");
        toast.info(`Now showing what we deliver to ${place}`);
      })
      .catch(() => {});
  }, [address]);

  // Express was switched off meanwhile: load what can be chosen now.
  const client = useQueryClient();
  const expressOff = quote.data?.blockers.includes("express_unavailable") ?? false;
  useEffect(() => {
    if (expressOff) void client.invalidateQueries({ queryKey: keys.slots });
  }, [client, expressOff]);

  if (items.length === 0 && !order.isPending && !order.isSuccess)
    return <Navigate to="/cart" replace />;
  if (!addresses.data) return <QueryState query={addresses} />;
  if (!options.data) return <QueryState query={options} />;
  if (!settings.data) return <QueryState query={settings} />;
  if (!me.data) return <QueryState query={me} />;

  const data = quote.data;
  // Wait only while the prices shown are for another choice (such as just after picking
  // Express). Background refreshes don't block the button: the API checks everything again.
  const ready = Boolean(
    address && delivery && paymentMethod && data?.canOrder && !quote.isPlaceholderData,
  );

  const submit = () => {
    if (!address || !delivery || !paymentMethod || !data) return;
    order.submit(
      {
        addressId: address.id,
        items: items.map(({ productId, variantId, qty }) => ({ productId, variantId, qty })),
        delivery,
        paymentMethod,
        expectedTotal: data.total,
      },
      address,
    );
  };

  // The notices next to the bill, one for each thing in the way.
  const notices = (data && pincode ? data.blockers : []).map((blocker) => ({
    blocker,
    text: (
      <>
        {data && pincode && blockerText(blocker, data, pincode, "Choose or add another address.")}
        {blocker === "items_need_attention" && (
          <>
            {" "}
            <Link to="/cart" className="font-semibold underline">
              Review cart
            </Link>
          </>
        )}
      </>
    ),
  }));

  // Phones: the notices are far below the first step, so the first reason is also at the button.
  let reason: ReactNode = null;
  if (!ready && !order.isPending) {
    if (addresses.data.items.length === 0) reason = "Add a delivery address to place your order.";
    else if (addressGone) reason = "Choose a delivery address.";
    else if (!firstChoice(options.data)) reason = "There are no delivery times left right now.";
    else if (choiceGone) reason = "Choose a delivery time.";
    else if (methodGone) reason = "Choose how to pay.";
    else if (!quote.isLoading && !quote.isPlaceholderData) {
      reason = notices[0]?.text ?? quote.error?.message;
    }
  }

  const placeButton = (
    <Button size="lg" className="w-full" disabled={!ready || order.isPending} onClick={submit}>
      {order.isPending
        ? "Placing your order…"
        : placeLabel(paymentMethod, data?.canOrder ? data.total : undefined)}
    </Button>
  );

  return (
    <Page className="pb-40 md:pb-6">
      <PageHeader title="Checkout" back="/cart" />
      <div className="grid gap-6 md:grid-cols-[1fr_22rem] md:items-start">
        <div className="grid gap-6">
          <Step number={1} title="Deliver to">
            <AddressPicker
              addresses={addresses.data.items}
              value={address?.id}
              gone={addressGone}
              onChange={chooseAddress}
            />
          </Step>
          <Step number={2} title="Delivery time">
            <DeliveryPicker
              options={options.data}
              value={delivery}
              choiceGone={choiceGone}
              onChange={chooseDelivery}
            />
          </Step>
          <Step number={3} title="Payment">
            <PaymentPicker
              settings={settings.data}
              value={paymentMethod}
              gone={methodGone}
              onChange={choosePayment}
            />
          </Step>
        </div>

        <aside className="grid gap-3 md:sticky md:top-20">
          <UnansweredOrder className="max-md:hidden" />
          {notices.map(({ blocker, text }) => (
            <Notice key={blocker} tone="warning" icon={TriangleAlert}>
              {text}
            </Notice>
          ))}
          {quote.isError && <LoadError error={quote.error} onRetry={() => void quote.refetch()} />}
          <BillCard quote={data} updating={quote.isPlaceholderData} />
          <div className="max-md:hidden">{placeButton}</div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
        <div role="status">
          <UnansweredOrder className="mb-2" />
          {reason && <p className="mb-2 text-sm font-medium">{reason}</p>}
        </div>
        {placeButton}
      </div>
    </Page>
  );
}
