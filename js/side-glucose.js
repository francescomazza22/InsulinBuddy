// "Last 3 hours" card beside the dose on an iPad or computer (2.114.0): glucose since a few hours ago, with what was eaten
// and dosed marked on it, so the context for the next dose is in view without opening anything. Describes only; the dose
// itself still comes from computeDose alone.
import { isNonMealEntry } from "./history.js";
import { isLowTreatment } from "./low-kind.js";

export const SIDE_HOURS = 3;

const bolusOf = e => (e.noInsulin ? 0 : Math.max(0, (Number(e.mealDose) || 0) + (Number(e.correctionDose) || 0)));

/** Events to mark on the chart: meals, corrections and treated lows logged in the window, oldest first. */
export function sideEvents(history, { now, hours = SIDE_HOURS } = {}) {
  const from = now - hours * 3600_000;
  const out = [];
  for (const e of history || []) {
    if (!e || isNonMealEntry(e) || !(e.ts >= from) || e.ts > now + 60_000) continue;
    const carbs = Math.max(0, Number(e.totalCarbs) || 0);
    const units = bolusOf(e);
    if (!(carbs > 0) && !(units > 0)) continue;
    out.push({ t: e.ts, carbs: Math.round(carbs), units: Math.round(units * 10) / 10, guess: !!e.carbsUnknown, low: isLowTreatment(e) && carbs > 0 });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Readings in the window, oldest first: { t, sgv }. */
export function sidePoints(entries, { now, hours = SIDE_HOURS } = {}) {
  const from = now - hours * 3600_000;
  return (entries || [])
    .filter(e => e && typeof e.sgv === "number" && e.sgv > 0 && e.date >= from && e.date <= now + 60_000)
    .map(e => ({ t: e.date, sgv: e.sgv }))
    .sort((a, b) => a.t - b.t);
}

/** Plain-English totals for the window: "62 g carbs · 6.5 u insulin in the last 3 hours", or null when nothing was logged. */
export function sideSummary(events, hours = SIDE_HOURS) {
  if (!events.length) return null;
  const carbs = events.reduce((s, e) => s + e.carbs, 0);
  const units = Math.round(events.reduce((s, e) => s + e.units, 0) * 10) / 10;
  const parts = [];
  if (carbs > 0) parts.push(`${carbs} g carbs`);
  if (units > 0) parts.push(`${units} u insulin`);
  return `${parts.join(", ")} in the last ${hours} hours`;
}
