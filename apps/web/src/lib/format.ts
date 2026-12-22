import { formatPaise } from "#shared";

// The shop is in India: dates and times are always shown in India time.
const IST = "Asia/Kolkata";

const dateTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const weekdayDate = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** "19 Dec, 5:30 pm" */
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** "19 Dec 2026" */
export const formatDate = (iso: string) => dateOnly.format(new Date(iso));

/** A delivery date such as "2026-12-19" → "Sat, 19 Dec" */
export const formatDay = (date: string) => weekdayDate.format(new Date(`${date}T00:00:00Z`));

/** Whole percent saved against the MRP, or 0. */
export const discountPercent = (price: number, mrp: number) =>
  price < mrp ? Math.floor(((mrp - price) / mrp) * 100) : 0;

/** "+91 98765 43210" */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/^\+91/, "");
  return digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

/** "12 Church Street, near the park – 400001" */
export const formatAddress = (a: {
  line1: string;
  landmark?: string | undefined;
  pincode: string;
}) => `${a.line1}${a.landmark ? `, ${a.landmark}` : ""} – ${a.pincode}`;

/** "1 order", "3 orders" */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** "Delivery ₹20", or "Free delivery" when there's no fee. */
export const deliveryFeeText = (fee: number) =>
  fee > 0 ? `Delivery ${formatPaise(fee)}` : "Free delivery";
