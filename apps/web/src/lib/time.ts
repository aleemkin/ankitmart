// "en-CA" formats dates as YYYY-MM-DD, the format the API uses for delivery dates.
const istDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

/** Today's date in India, such as "2026-12-19". */
export const istToday = (now: Date = new Date()) => istDate.format(now);
