import type { PaymentMethod, Settings } from "#shared";

/** UPI also needs the shop's UPI ID, which starts out empty. */
export const methodOffered = (method: PaymentMethod, settings: Settings) =>
  method === "upi" ? settings.upiEnabled && Boolean(settings.upiVpa) : settings.codEnabled;

/** "UPI or cash on delivery": how customers can pay right now, or "" if nothing is on. */
export const payBy = (settings: Settings) =>
  [methodOffered("upi", settings) && "UPI", settings.codEnabled && "cash on delivery"]
    .filter(Boolean)
    .join(" or ");
