// 2.108.0: "Evening basal · Log 17u" on the Calculator. Pure: works out whether a basal dose is due now, from his own
// log and plan, and what the one-tap dose would be. It never works a dose out: the dose is his usual one (Settings >
// Dosing) or, with none set, his last logged dose of the same insulin and slot (basalStartDose), exactly as the Log basal
// sheet starts. Anything unusual (a big change, the wrong time of day, activity) is left to the sheet.
import { isBasalEntry, basalStartDose, basalSlotLabel } from "./history.js";
import { basalPlan, sameBasalKind, insulinName } from "./basal-insulin.js";

const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const DUE_LOOKBACK_DAYS = 14;     // he must have logged this dose in the app in the last two weeks, or no card
export const DUE_EARLY_MIN = 60;         // the card shows from an hour before his usual time
export const DUE_LATE_MIN = 120;         // and turns amber two hours after it
export const DEFAULT_TIME_MIN = { am: 7 * 60, pm: 21 * 60 };

const midnight = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
// Minutes after midnight. An evening dose taken just after midnight (00:30) counts as 24:30, so the median stays in the evening.
const minuteOfDay = (ts, slot) => { const d = new Date(ts); const m = d.getHours() * 60 + d.getMinutes(); return slot === "pm" && m < 4 * 60 ? m + 24 * 60 : m; };
const median = xs => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2); };

/** His usual time for a slot, in minutes after midnight (may be over 1440 for an evening dose after midnight):
 *  the median of that slot's doses of the plan's insulin in the last two weeks, or null with none. */
export function usualBasalTime(history, slot, plan, now = Date.now()) {
  const match = sameBasalKind(plan);
  const mins = (history || [])
    .filter(e => isBasalEntry(e) && e.basalSlot === slot && e.basalDose > 0 && e.ts <= now && e.ts > now - DUE_LOOKBACK_DAYS * DAY && match(e))
    .slice(0, 14)
    .map(e => minuteOfDay(e.ts, slot));
  return mins.length ? median(mins) : null;
}

/** One slot's window around a given day: { target, start, late, end } in ms. */
function windowFor(dayStart, usualMin) {
  const target = dayStart + usualMin * MIN;
  return { target, start: target - DUE_EARLY_MIN * MIN, late: target + DUE_LATE_MIN * MIN, end: Math.max(dayStart + DAY, target + 3 * HOUR) };
}

/**
 * The basal dose due now, or null.
 * -> { slot, label ("Evening basal"), insulin ("Levemir" or ""), units, from ("usual" | "last"), target (ms), late (bool) }
 * Shown only when: he has logged that slot's dose of this insulin in the app within two weeks; the time is between an hour
 * before his usual time and midnight (or 3 h after a late usual time; for twice a day the morning card stops an hour before
 * the evening one starts); and that slot has no dose since 6 h before the usual time.
 */
export function basalDue({ history = [], plan: rawPlan = null, baseline = null, now = Date.now() } = {}) {
  const plan = basalPlan(rawPlan);
  const match = sameBasalKind(plan);
  const slots = plan.perDay === 1 ? [plan.onceSlot] : ["am", "pm"];
  const times = {};
  for (const slot of slots) times[slot] = usualBasalTime(history, slot, plan, now);
  const found = [];
  for (const slot of slots) {
    const usual = times[slot];
    if (usual == null) continue;   // never logged here lately: he may log basal elsewhere, so no nagging
    // Today's window, and yesterday's (an evening dose usually taken after midnight is still "due" at 00:20)
    for (const day of [midnight(now), midnight(now) - DAY]) {
      const w = windowFor(day, usual);
      if (slot === "am" && plan.perDay === 2 && times.pm != null) w.end = Math.min(w.end, windowFor(day, times.pm).start);
      if (now < w.start || now >= w.end) continue;
      const taken = history.some(e => isBasalEntry(e) && e.basalSlot === slot && e.ts >= w.target - 6 * HOUR && e.ts <= now + 5 * MIN);
      if (taken) continue;
      const last = lastOfKind(history, slot, match);
      const start = basalStartDose(baseline, last, slot);
      if (!start || !(start.units > 0)) continue;
      found.push({ slot, label: `${basalSlotLabel(slot)} basal`, insulin: insulinName(plan.insulin, plan.customName), units: start.units, from: start.from, target: w.target, late: now >= w.late });
    }
  }
  if (!found.length) return null;
  found.sort((a, b) => a.target - b.target);   // two at once (a missed morning and a due evening): the older one first
  return found[0];
}

function lastOfKind(history, slot, match) {
  let best = null;
  for (const e of history) if (isBasalEntry(e) && e.basalSlot === slot && e.basalDose > 0 && match(e) && (!best || e.ts > best.ts)) best = { units: e.basalDose, ts: e.ts };
  return best;
}

/** "22:30" style, for the card's "due about 22:30". */
export function dueClock(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
