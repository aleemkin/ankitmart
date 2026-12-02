const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const rupeesAndPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats whole paise for display: 10000 → "₹100", 12350 → "₹123.50", 10000000 → "₹1,00,000". */
export function formatPaise(paise: number): string {
  return paise % 100 === 0 ? wholeRupees.format(paise / 100) : rupeesAndPaise.format(paise / 100);
}

/** Converts a rupee amount typed by the admin (such as 49.5) to whole paise (4950). */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
