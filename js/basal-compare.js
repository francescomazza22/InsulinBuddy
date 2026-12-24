// Before and after a change of background insulin (2.154.0): Levemir to Lantus, or twice a day to once a day. Nights, glucose
// on waking and time in range on each side. Pure; it describes what happened and never works out or suggests a basal dose.
import { entryBasalKind } from "./basal-insulin.js";
import { overnightStats, sortReadings, readingsBetween, median } from "./insights.js";

const MIN = 60000, HOUR = 3600000, DAY = 24 * HOUR;
// The first days on a new insulin still carry the old one, so they are left out of "after".
export const SETTLE_DAYS = 3;
export const COMPARE_MIN_NIGHTS = 3;

const isBasal = e => !!e && (e.entryType === "basal" || e.mealType === "basal") && Number.isFinite(e.ts) && Number(e.basalDose) > 0;
const mean = v => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
const keyOf = k => `${k.insulin || ""}|${String(k.name || "").toLowerCase()}|${k.perDay}`;
export const kindText = k => `${k.name || "Basal"} ${k.perDay === 1 ? "once" : "twice"} a day`;

/** The insulin in use (the run of the latest kind of dose) and the kind before it: { now: { kind, since }, before: { kind, from, to } | null }. */
export function basalChange(history, plan) {
  const list = (history || []).filter(isBasal).sort((a, b) => a.ts - b.ts).map(e => ({ ts: e.ts, kind: entryBasalKind(e, plan) }));
  if (!list.length) return null;
  const last = list[list.length - 1], k = keyOf(last.kind);
  let i = list.length - 1;
  while (i > 0 && keyOf(list[i - 1].kind) === k) i--;
  if (i === 0) return { now: { kind: last.kind, since: list[0].ts }, before: null };
  const prev = list[i - 1], pk = keyOf(prev.kind);
  let j = i - 1;
  while (j > 0 && keyOf(list[j - 1].kind) === pk) j--;
  return { now: { kind: last.kind, since: list[i].ts }, before: { kind: prev.kind, from: list[j].ts, to: list[i].ts } };
}

/** Nights, waking glucose, time in range and basal a day between two moments. */
export function basalPeriod(history, readings, from, to) {
  const sorted = readingsBetween(sortReadings(readings), from, to);
  const list = (history || []).filter(e => e && Number.isFinite(e.ts) && e.ts >= from && e.ts <= to);
  const food = list.filter(e => !isBasal(e) && e.entryType !== "activity").sort((a, b) => a.ts - b.ts);
  const nights = [], waking = [];
  const a = new Date(from);
  for (let d = new Date(a.getFullYear(), a.getMonth(), a.getDate()); d.getTime() <= to; d.setDate(d.getDate() + 1)) {
    const at = h => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).getTime();
    const t0 = at(0), t1 = at(6);
    if (t0 >= from && t1 <= to) {
      const w = readingsBetween(sorted, t0, t1).map(r => r.mgdl);
      if (w.length >= (6 * 12) * 0.5) nights.push({ avg: mean(w), low: w.some(v => v < 70), min: Math.min(...w) });
    }
    // On waking: the half hour before the first thing logged from 05:00 to 11:00, or around 07:00 when nothing was.
    const first = food.find(e => e.ts >= at(5) && e.ts < at(11));
    const end = first ? first.ts : at(7) + 15 * MIN;
    if (end <= to && end - 30 * MIN >= from) { const g = median(readingsBetween(sorted, end - 30 * MIN, end).map(r => r.mgdl)); if (g != null) waking.push(g); }
  }
  const v = sorted.map(r => r.mgdl), pct = f => (v.length ? (v.filter(f).length / v.length) * 100 : null);
  const byDay = new Map();
  for (const e of list.filter(isBasal)) { const k = new Date(e.ts).toDateString(); byDay.set(k, (byDay.get(k) || 0) + Number(e.basalDose)); }
  // The first and last day may hold only one of two doses, so the median day is used.
  const quiet = overnightStats(list, sorted);
  return {
    from, to, nights: nights.length, nightAvg: mean(nights.map(n => n.avg)), lowNights: nights.filter(n => n.low).length,
    waking: mean(waking), wakingDays: waking.length, quietNights: quiet.n, drift: quiet.n ? quiet.avgDrift : null,
    tir: pct(x => x >= 70 && x <= 180), lowPct: pct(x => x < 70), basalPerDay: median([...byDay.values()]),
    profiles: [...new Set(list.map(e => e.profile).filter(Boolean))].sort()
  };
}

/**
 * What the card shows for the readings loaded (from `since`): null with no basal logged; `before` null when the change isn't in
 * this period; `settling` while the new insulin has been used for less than SETTLE_DAYS.
 */
export function compareBasal(history, readings, plan, { since, now = Date.now() } = {}) {
  const c = basalChange(history, plan);
  if (!c) return null;
  const changed = c.before && c.now.since > since ? c.now.since : null;
  const start = changed == null ? Math.max(since, c.now.since) : changed + SETTLE_DAYS * DAY;
  return {
    nowKind: c.now.kind, changedAt: c.before ? c.now.since : null, changeInPeriod: changed != null,
    settling: changed != null && now < start + DAY,
    now: now > start ? basalPeriod(history, readings, start, now) : null,
    beforeKind: c.before ? c.before.kind : null,
    before: changed != null ? basalPeriod(history, readings, Math.max(since, c.before.from), changed) : null
  };
}
