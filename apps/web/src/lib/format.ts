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

/** "12% off", or null when there's no discount. */
export function discountLabel(price: number, mrp: number): string | null {
  if (mrp <= 0 || price >= mrp) return null;
  const percent = Math.floor(((mrp - price) / mrp) * 100);
  return percent >= 1 ? `${percent}% off` : null;
}

/** "+91 98765 43210" */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/^\+91/, "");
  return digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

/** "1 order", "3 orders" */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
