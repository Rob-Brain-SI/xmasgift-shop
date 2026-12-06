// Europe/Madrid day helpers for the /stats/ dashboard.
// This file exports no onRequest* handlers, so Pages does not turn it into a route.
export const STATS_TZ = "Europe/Madrid";

const DAY_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: STATS_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dayInMadrid(date = new Date()) {
  return DAY_FMT.format(date);
}

export function dayFromMs(ms) {
  return DAY_FMT.format(new Date(Number(ms)));
}

export function formatNowMadrid(date = new Date()) {
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: STATS_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

/** The last n Madrid calendar days ending today, e.g. { start: "2026-11-22", end: "2026-11-28" }. */
export function lastNMadridDays(n, now = new Date()) {
  const end = dayInMadrid(now);
  // Step back by calendar days from the Madrid date (noon UTC avoids DST edge cases).
  const [y, m, d] = end.split("-").map(Number);
  const startDate = new Date(Date.UTC(y, m - 1, d - (n - 1), 12));
  const start = startDate.toISOString().slice(0, 10);
  return { start, end };
}
