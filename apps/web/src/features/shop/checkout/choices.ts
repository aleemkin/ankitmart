import { useEffect, useRef, useState } from "react";
import type { DeliveryChoice, DeliveryOptions, PaymentMethod, Settings } from "#shared";
import { methodOffered } from "../payment-methods.ts";
import { firstChoice, isStillOffered } from "./steps/DeliveryPicker.tsx";

/** What the customer picked, kept while they leave checkout, such as to add an address. */
let picked: { delivery?: DeliveryChoice; paymentMethod?: PaymentMethod } = {};

export const forgetChoices = () => {
  picked = {};
};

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

/** How to pay: UPI when the shop takes it, until the customer picks. */
export function usePaymentChoice(settings: Settings | undefined) {
  const [paymentMethod, setPaymentMethod] = useState(picked.paymentMethod);

  useEffect(() => {
    if (!settings) return;
    if (paymentMethod && methodOffered(paymentMethod, settings)) return;
    setPaymentMethod(
      methodOffered("upi", settings) ? "upi" : settings.codEnabled ? "cod" : undefined,
    );
  }, [settings, paymentMethod]);

  const choosePayment = (method: PaymentMethod) => {
    picked.paymentMethod = method;
    setPaymentMethod(method);
  };
  return { paymentMethod, choosePayment };
}
