import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Address, DeliveryChoice, DeliveryOptions, PaymentMethod, Settings } from "#shared";
import { deliveryLocation, forgetTappedAddress } from "../location/location.ts";
import { checkPincode } from "../location/queries.ts";
import { methodOffered } from "../payment-methods.ts";
import { forgetPicked, pickedBy, rememberPicked } from "./picked.ts";
import { firstChoice, isStillOffered } from "./steps/DeliveryPicker.tsx";

/** When the customer logs out or somebody else logs in. */
export const forgetChoices = () => {
  forgetPicked();
  forgetTappedAddress();
};

/** Why no address is chosen: it was deleted, or they moved to an area where they have none. */
export type AddressMissing = "deleted" | "none-in-area";

/**
 * Where to deliver. It starts with the address just added (`added`), else the one tapped in the
 * location dialog, else the one picked here before, else one in the area the customer shops in.
 * When the chosen one is deleted, the customer chooses again: groceries must never go to an
 * address nobody picked. Choosing another area over the open checkout counts too, as the top of
 * the page then says "Delivering to" that area.
 */
export function useAddressChoice(
  userId: string,
  addresses: Address[] | undefined,
  added: string | undefined,
) {
  const [addressId, setAddressId] = useState<string>();
  const [missing, setMissing] = useState<AddressMissing>();
  const location = deliveryLocation.use();
  const tapped = location?.addressId;
  const last = useRef(location);

  const select = (id: string | undefined, why?: AddressMissing) => {
    setAddressId(id);
    setMissing(id ? undefined : why);
  };

  const chooseAddress = (id: string) => {
    rememberPicked(userId, { addressId: id, pincode: location?.pincode });
    // Picked later than the one in the location dialog, so it counts instead.
    forgetTappedAddress();
    select(id);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: these functions are new in each render
  useEffect(() => {
    if (!addresses) return;
    const find = (id: string | undefined) => addresses.find((a) => a.id === id);
    const before = last.current;
    last.current = location;
    // Another address or area chosen in the location dialog, over the open checkout.
    if (tapped !== before?.addressId && find(tapped)) return select(tapped);
    if (
      location &&
      location.pincode !== before?.pincode &&
      (missing || (addressId && find(addressId)?.pincode !== location.pincode))
    ) {
      return select(inArea(addresses, location.pincode)?.id, "none-in-area");
    }

    if (missing || find(addressId)) return;
    const { addressId: pickedId } = pickedBy(userId);
    if (addressId) select(undefined, "deleted");
    else if (added && find(added)) chooseAddress(added);
    else if (pickedId && !find(pickedId) && !find(tapped)) {
      select(undefined, "deleted"); // while they were away from checkout
    } else select(firstAddress(addresses, userId)?.id);
  }, [addresses, addressId, missing, added, location]);

  return { address: addresses?.find((a) => a.id === addressId), missing, chooseAddress };
}

const inArea = (all: Address[], pincode: string | undefined) => {
  const here = all.filter((a) => a.pincode === pincode);
  return here.find((a) => a.isDefault) ?? here[0];
};

function firstAddress(all: Address[], userId: string): Address | undefined {
  const location = deliveryLocation.get();
  const picked = pickedBy(userId);
  return (
    // Tapped or picked: it counts wherever it is, also when its pincode was corrected since.
    all.find((a) => a.id === location?.addressId) ??
    all.find(
      (a) =>
        a.id === picked.addressId &&
        (!location || [a.pincode, picked.pincode].includes(location.pincode)),
    ) ??
    inArea(all, location?.pincode) ??
    all.find((a) => a.isDefault) ??
    all[0]
  );
}

/** The shop then shows products for the address the customer is ordering to. */
export function useShopFollowsAddress(userId: string, address: Address | undefined) {
  useEffect(() => {
    if (!address || deliveryLocation.get()?.pincode === address.pincode) return;
    let current = true; // false once another address or area is chosen
    checkPincode(address.pincode)
      .then((result) => {
        if (!result.serviceable || !current) return;
        const area = result.area ?? "";
        const { id, pincode } = address;
        const tapped = deliveryLocation.get()?.addressId === id;
        if (pickedBy(userId).addressId === id) rememberPicked(userId, { pincode });
        deliveryLocation.set({ pincode, area, ...(tapped && { addressId: id }) });
        toast.info(`Now showing what we deliver to ${[area, pincode].filter(Boolean).join(", ")}`);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [address, userId]);
}

/**
 * The delivery time: the first slot until the customer picks one. When the chosen one closes,
 * they choose again: it's never swapped for another time, or for Express, which can cost extra.
 */
export function useDeliveryChoice(userId: string, options: DeliveryOptions | undefined) {
  const [delivery, setDelivery] = useState(pickedBy(userId).delivery);
  const [choiceGone, setChoiceGone] = useState(false);
  const preselected = useRef(delivery !== undefined);

  const dropChoice = () => {
    setDelivery(undefined);
    setChoiceGone(true);
  };

  useEffect(() => {
    if (!options) return;
    if (delivery) {
      if (isStillOffered(delivery, options)) return;
      setDelivery(undefined);
      setChoiceGone(true);
    } else if (!preselected.current) {
      const first = firstChoice(options);
      if (!first) return;
      preselected.current = true;
      setDelivery(first);
    }
  }, [options, delivery]);

  const chooseDelivery = (choice: DeliveryChoice) => {
    rememberPicked(userId, { delivery: choice });
    setDelivery(choice);
    setChoiceGone(false);
  };
  return { delivery, choiceGone, chooseDelivery, dropChoice };
}

/**
 * How to pay: UPI when the shop takes it, until the customer picks. When the one they picked is
 * switched off (`methodGone`), they choose again: it's never swapped for the other.
 */
export function usePaymentChoice(userId: string, settings: Settings | undefined) {
  const [choice, setChoice] = useState(pickedBy(userId).paymentMethod);
  const choosePayment = (method: PaymentMethod) => {
    rememberPicked(userId, { paymentMethod: method });
    setChoice(method);
  };

  const offered = (method: PaymentMethod) => settings && methodOffered(method, settings);
  const method = choice ?? (offered("upi") ? "upi" : "cod");
  return {
    paymentMethod: offered(method) ? method : undefined,
    methodGone: settings && choice && !offered(choice) ? choice : undefined,
    choosePayment,
  };
}
