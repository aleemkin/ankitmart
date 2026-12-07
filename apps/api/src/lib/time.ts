// The shop is in India, so "today", slot times and delivery dates all use India time.
// India has no daylight saving: it is always UTC+05:30.
const IST_OFFSET_MS = 330 * 60 * 1000;

function shifted(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString();
}

/** Today's date in India, such as "2026-12-19". */
export function istDate(now: Date = new Date()): string {
  return shifted(now).slice(0, 10);
}

/** The time in India, such as "17:05". */
export function istTime(now: Date = new Date()): string {
  return shifted(now).slice(11, 16);
}

/** Adds days to a date such as "2026-12-19". */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
