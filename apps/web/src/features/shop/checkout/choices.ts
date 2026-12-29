import { useEffect, useRef, useState } from "react";
import type { Address, DeliveryChoice, DeliveryOptions, PaymentMethod, Settings } from "#shared";
import { deliveryLocation, forgetTappedAddress } from "../location/location.ts";
import { methodOffered } from "../payment-methods.ts";
import { firstChoice, isStillOffered } from "./steps/DeliveryPicker.tsx";

/** What the customer picked, kept while they leave checkout, such as to add an address. */
let picked: { addressId?: string; delivery?: DeliveryChoice; paymentMethod?: PaymentMethod } = {};

/** After an order was placed. The next one starts from the beginning. */
export const forgetPicked = () => {
  picked = {};
};

/** When the customer logs out or somebody else logs in. */
export const forgetChoices = () => {
  forgetPicked();
  forgetTappedAddress();
};

/**
 * Where to deliver. It starts with the address just added (`added`), else the one tapped in the
 * location dialog, else one in the area the customer shops in. When the chosen one is deleted,
 * the customer chooses again: groceries must never go to an address nobody picked.
 */
export function useAddressChoice(addresses: Address[] | undefined, added: string | undefined) {
  const [addressId, setAddressId] = useState<string>();
  const [addressGone, setAddressGone] = useState(false);
  const tapped = deliveryLocation.use()?.addressId;
  const lastTapped = useRef(tapped);

  const chooseAddress = (id: string) => {
    picked.addressId = id;
    // Picked later than the one in the location dialog, so it counts instead.
    forgetTappedAddress();
    setAddressId(id);
    setAddressGone(false);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: chooseAddress is new in each render
  useEffect(() => {
    if (!addresses) return;
    const has = (id: string | undefined) => addresses.some((a) => a.id === id);
    // Another address tapped in the location dialog, over the open checkout.
    if (tapped !== lastTapped.current) {
      lastTapped.current = tapped;
      if (tapped && has(tapped)) {
        setAddressId(tapped);
        setAddressGone(false);
        return;
      }
    }
    if (addressGone || has(addressId)) return;
    if (addressId) {
      setAddressId(undefined);
      setAddressGone(true);
    } else if (added && has(added)) {
      chooseAddress(added);
    } else if (picked.addressId && !has(picked.addressId) && !has(tapped)) {
      setAddressGone(true); // deleted while they were away from checkout
    } else {
      const first = firstAddress(addresses);
      if (first) setAddressId(first.id);
    }
  }, [addresses, addressId, addressGone, added, tapped]);

  const address = addresses?.find((a) => a.id === addressId);
  return { address, addressGone, chooseAddress };
}

function firstAddress(all: Address[]): Address | undefined {
  const location = deliveryLocation.get();
  const here = all.filter((a) => a.pincode === location?.pincode);
  return (
    here.find((a) => a.id === location?.addressId) ??
    here.find((a) => a.id === picked.addressId) ??
    here.find((a) => a.isDefault) ??
    here[0] ??
    all.find((a) => a.isDefault) ??
    all[0]
  );
}

/**
 * The delivery time: the first slot until the customer picks one. When the chosen one closes,
 * they choose again: it's never swapped for another time, or for Express, which can cost extra.
 */
export function useDeliveryChoice(options: DeliveryOptions | undefined) {
  const [delivery, setDelivery] = useState(picked.delivery);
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
    picked.delivery = choice;
    setDelivery(choice);
    setChoiceGone(false);
  };
  return { delivery, choiceGone, chooseDelivery, dropChoice };
}

/**
 * How to pay: UPI when the shop takes it, until the customer picks. When the one they picked is
 * switched off (`methodGone`), they choose again: it's never swapped for the other.
 */
export function usePaymentChoice(settings: Settings | undefined) {
  const [choice, setChoice] = useState(picked.paymentMethod);
  const choosePayment = (method: PaymentMethod) => {
    picked.paymentMethod = method;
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
