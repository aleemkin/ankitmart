import type { PaymentMethod, Settings } from "#shared";

/** UPI also needs the shop's UPI ID, which starts out empty. */
export const methodOffered = (method: PaymentMethod, settings: Settings) =>
  method === "upi" ? settings.upiEnabled && Boolean(settings.upiVpa) : settings.codEnabled;

/** How customers can pay right now, to follow "Pay by", or "" if nothing is on. */
export function payBy(settings: Settings): string {
  const upi = methodOffered("upi", settings);
  if (!settings.codEnabled) return upi ? "UPI" : "";
  return `${upi ? "UPI now, or " : ""}cash or UPI at your door`;
}
