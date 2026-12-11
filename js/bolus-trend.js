// Bolus over time (2.132.0; ranges and summary 2.133.0): total bolus (meal + correction insulin) per day for the Trends
// "Bolus over time" card. Pure: history in, series out. Day totals come from buildTrendBuckets (js/calc.js), so a day here
// is exactly the day the "Daily insulin dose" chart shows: basal and activity never count, a reduction comes off the meal
// insulin, corrections only add.
//
// The range is the last N COMPLETED days (today is still in progress and would always look low), like the FreeStyle
// reports: 7, 14, 30, 60, 90 days, 6 months, 1 year. A day with nothing logged is a GAP, not a zero (an unlogged day isn't
// a day without insulin). The smooth line is the average of the logged days in the trailing window (7 days), drawn only
// where that window has at least `minDays` logged days. The previous period of the same length gives the change.
import { buildTrendBuckets } from "./calc.js";

export const BOLUS_RANGES = [
  { id: "7", label: "7d", long: "7 days", days: 7 },
  { id: "14", label: "14d", long: "14 days", days: 14 },
  { id: "30", label: "30d", long: "30 days", days: 30 },
  { id: "60", label: "60d", long: "60 days", days: 60 },
  { id: "90", label: "90d", long: "90 days", days: 90 },
  { id: "182", label: "6m", long: "6 months", days: 182 },
  { id: "365", label: "1y", long: "1 year", days: 365 }
];
export const DEFAULT_BOLUS_RANGE = "14";
/** A saved pick from 2.132.0 (90 / 180 / 365 / all) or anything unknown → a current range id. */
export function bolusRangeId(saved) {
  if (BOLUS_RANGES.some(r => r.id === saved)) return saved;
  if (saved === "180") return "182";
  if (saved === "all") return "365";
  return DEFAULT_BOLUS_RANGE;
}

const DAY_MS = 86400000;
const avgOf = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

/**
 * @param history  the log
 * @param opts.days     completed days to cover (today excluded)
 * @param opts.window   trailing average window in days (7)
 * @param opts.minDays  logged days a window needs before the average is drawn (3)
 * @returns {
 *   all:     [{ key, dose, meal, corr, logged }]  every completed day in the range, oldest first
 *   days:    the logged ones only
 *   rolling: [{ key, avg }]  one per logged day with enough days in its window
 *   avg, highest: { key, dose } | null, first, last (rolling ends), startKey, endKey, spanDays,
 *   prevAvg  the previous period's daily average, or null when it has too few logged days to compare
 *   change   (avg - prevAvg) / prevAvg, or null
 *   hasData  at least two logged days
 * }
 */
export function bolusOverTime(history, { days = 14, window = 7, minDays = 3, nowMs = Date.now() } = {}) {
  const span = Math.max(1, Math.round(days));
  // 2 × span completed days + today: the older half is the previous period, the newer half this one.
  const { buckets } = buildTrendBuckets(history || [], 2 * span + 1, nowMs);
  const past = buckets.slice(0, -1);
  const prevBuckets = past.slice(0, past.length - span), cur = past.slice(-span);
  const all = cur.map(b => ({ key: b.key, dose: b.dose, meal: b.meal, corr: b.corr, logged: b.entries > 0 }));
  const logged = all.filter(d => d.logged);
  // The average line looks back into the previous period too, so it starts at the left edge when the log allows.
  const lookback = prevBuckets.filter(b => b.entries > 0).map(b => ({ key: b.key, dose: b.dose }));
  const series = [...lookback, ...logged];
  const rolling = [];
  for (let i = lookback.length; i < series.length; i++) {
    const from = series[i].key - (window - 1) * DAY_MS - DAY_MS / 2;   // half a day of slack for clock changes
    const inWin = [];
    for (let j = i; j >= 0 && series[j].key > from; j--) inWin.push(series[j].dose);
    if (inWin.length >= minDays) rolling.push({ key: series[i].key, avg: avgOf(inWin) });
  }
  const avg = avgOf(logged.map(d => d.dose));
  const prevLogged = lookback.map(d => d.dose);
  const prevAvg = prevLogged.length >= Math.max(2, Math.ceil(span * 0.3)) ? avgOf(prevLogged) : null;
  const highest = logged.reduce((m, d) => (m == null || d.dose > m.dose ? d : m), null);
  return {
    all, days: logged, rolling, avg,
    highest: highest ? { key: highest.key, dose: highest.dose } : null,
    first: rolling.length ? rolling[0] : null,
    last: rolling.length ? rolling[rolling.length - 1] : null,
    startKey: all.length ? all[0].key : null,
    endKey: all.length ? all[all.length - 1].key : null,
    spanDays: all.length,
    prevAvg,
    change: prevAvg && logged.length ? (avg - prevAvg) / prevAvg : null,
    hasData: logged.length >= 2
  };
}

/** Any bolus logged in the last year (decides whether the card shows at all). */
export function hasAnyBolus(history, nowMs = Date.now()) {
  const since = nowMs - 366 * DAY_MS;
  return (history || []).some(e => e && e.entryType !== "basal" && e.entryType !== "activity" && e.ts >= since && e.ts < nowMs &&
    ((Number(e.mealDose) || 0) + (Number(e.correctionDose) || 0)) > 0);
}
