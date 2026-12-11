// Bolus over time (2.132.0): total bolus (meal + correction insulin) per day over months, for the Trends "Bolus over
// time" card. Pure: history in, series out. The day totals come from buildTrendBuckets (js/calc.js), so a day here is
// exactly the day the "Daily insulin dose" chart shows: basal and activity never count, a reduction comes off the meal
// insulin, corrections only add.
//
// A day with nothing logged is a GAP, not a zero (an unlogged day isn't a day without insulin). Today is left out: it is
// still in progress and would always look low. The smooth line is the average of the logged days in the trailing window
// (7 days by default), drawn only where that window has at least `minDays` logged days.
import { buildTrendBuckets } from "./calc.js";

export const BOLUS_RANGES = [
  { id: "90", label: "3 months", days: 90 },
  { id: "180", label: "6 months", days: 180 },
  { id: "365", label: "1 year", days: 365 },
  { id: "all", label: "All", days: null }
];

const DAY_MS = 86400000;
const isBolusSource = e => e && e.entryType !== "basal" && e.entryType !== "activity";

/** Days from the first logged meal or dose up to today (inclusive), at least 1. */
export function daysSinceFirst(history, nowMs = Date.now()) {
  let first = Infinity;
  for (const e of history || []) if (isBolusSource(e) && Number.isFinite(e.ts) && e.ts < first) first = e.ts;
  if (!Number.isFinite(first)) return 1;
  const a = new Date(first); a.setHours(0, 0, 0, 0);
  const b = new Date(nowMs); b.setHours(0, 0, 0, 0);
  return Math.max(1, Math.round((b - a) / DAY_MS) + 1);
}

/**
 * @param history  the log
 * @param opts.days     how many days back, today included (null = since the first entry)
 * @param opts.window   trailing average window in days (7)
 * @param opts.minDays  logged days a window needs before the average is drawn (3)
 * @returns { days: [{ key, dose, meal, corr }]  logged days only, oldest first, today excluded,
 *            rolling: [{ key, avg }]  one per logged day that has enough days in its window,
 *            avg, highest: { key, dose } | null, first, last  (first/last rolling averages), spanDays, hasData }
 */
export function bolusOverTime(history, { days = 90, window = 7, minDays = 3, nowMs = Date.now() } = {}) {
  const span = Math.max(2, days == null ? daysSinceFirst(history, nowMs) : days);
  const { buckets } = buildTrendBuckets(history || [], span, nowMs);
  const past = buckets.slice(0, -1);   // today is still in progress
  const logged = past.filter(b => b.entries > 0).map(b => ({ key: b.key, dose: b.dose, meal: b.meal, corr: b.corr }));
  const rolling = [];
  for (let i = 0; i < logged.length; i++) {
    const from = logged[i].key - (window - 1) * DAY_MS - DAY_MS / 2;   // half a day of slack for clock changes
    const inWin = [];
    for (let j = i; j >= 0 && logged[j].key > from; j--) inWin.push(logged[j].dose);
    if (inWin.length >= minDays) rolling.push({ key: logged[i].key, avg: inWin.reduce((s, v) => s + v, 0) / inWin.length });
  }
  const avg = logged.length ? logged.reduce((s, d) => s + d.dose, 0) / logged.length : 0;
  const highest = logged.reduce((m, d) => (m == null || d.dose > m.dose ? d : m), null);
  return {
    days: logged, rolling, avg,
    highest: highest ? { key: highest.key, dose: highest.dose } : null,
    first: rolling.length ? rolling[0] : null,
    last: rolling.length ? rolling[rolling.length - 1] : null,
    startKey: past.length ? past[0].key : null,
    endKey: past.length ? past[past.length - 1].key : null,
    spanDays: past.length,
    hasData: logged.length >= 2
  };
}
