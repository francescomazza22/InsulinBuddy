// "Before my lows" (2.154.0): starts from each low and looks back at what was logged before it. Pure functions over stored
// readings ({ at, mgdl }) and the history. It describes what came first, not what caused it, and never suggests a dose.
//
// Because activity or insulin is logged on most days, "39 of 75 lows came after activity" says little by itself: the hours
// after activity may simply be most of the day. So every group also gets its RATE: lows per 24 hours actually spent in it.
import { glucoseEvents, readingIntervalMinutes } from "./glucose-stats.js";

const MIN = 60000, HOUR = 3600000;
export const BOLUS_HOURS = 4, ACTIVITY_HOURS = 6, BEFORE_LOW_MGDL = 70;
export const LOW_GROUPS = ["both", "activity", "bolus", "neither"];
export const DAY_PARTS = [["Night", 0, 6], ["Morning", 6, 11], ["Midday", 11, 15], ["Afternoon", 15, 19], ["Evening", 19, 24]];
// A group needs this many lows and this many hours before its rate is worth comparing.
export const RATE_MIN_LOWS = 3, RATE_MIN_HOURS = 24;

const num = v => Number(v) || 0;
const unitsOf = e => num(e.mealDose) + num(e.correctionDose);

/** @returns {{ days, lows: object[], groups: object[], parts: object[], bolus: object, perWeek, top }} */
export function beforeLows(entries, readings) {
  const rs = (readings || []).filter(r => r && Number.isFinite(r.at) && Number.isFinite(r.mgdl)).sort((a, b) => a.at - b.at);
  if (!rs.length) return { days: 0, lows: [], groups: [], parts: [], bolus: {}, perWeek: 0, top: null };
  const step = readingIntervalMinutes(rs);
  const list = (entries || []).filter(e => e && Number.isFinite(e.ts));
  const doses = list.filter(e => e.entryType !== "basal" && e.mealType !== "basal" && e.entryType !== "activity" && !e.noInsulin && unitsOf(e) > 0).sort((a, b) => a.ts - b.ts);
  const acts = list.filter(e => e.entryType === "activity").map(e => ({ e, from: e.ts, to: e.ts + num(e.durationMin) * MIN + ACTIVITY_HOURS * HOUR })).sort((a, b) => a.from - b.from);
  const dosesBefore = t => doses.filter(e => e.ts <= t && t - e.ts <= BOLUS_HOURS * HOUR);
  const actsBefore = t => acts.filter(a => a.from <= t && t <= a.to).map(a => a.e);
  const groupOf = (b, a) => (b && a ? "both" : a ? "activity" : b ? "bolus" : "neither");

  // The readings are walked once, so the "is there a dose / an activity before this moment" answers come from sweeping pointers.
  const hours = { both: 0, activity: 0, bolus: 0, neither: 0 };
  let di = -1, ai = 0, actEnd = -Infinity;
  for (const r of rs) {
    while (di + 1 < doses.length && doses[di + 1].ts <= r.at) di++;
    while (ai < acts.length && acts[ai].from <= r.at) { actEnd = Math.max(actEnd, acts[ai].to); ai++; }
    hours[groupOf(di >= 0 && r.at - doses[di].ts <= BOLUS_HOURS * HOUR, r.at <= actEnd)] += step / 60;
  }

  const lows = glucoseEvents(rs, v => v < BEFORE_LOW_MGDL, { intervalMin: step }).events.map(ev => {
    const b = dosesBefore(ev.at), a = actsBefore(ev.at), h = new Date(ev.at).getHours();
    let lowest = Infinity;
    for (const r of rs) { if (r.at < ev.at) continue; if (r.at > ev.at + ev.minutes * MIN) break; lowest = Math.min(lowest, r.mgdl); }
    return {
      at: ev.at, minutes: ev.minutes, lowest, group: groupOf(b.length > 0, a.length > 0),
      part: DAY_PARTS.find(p => h >= p[1] && h < p[2])[0],
      units: Math.round(b.reduce((s, e) => s + unitsOf(e), 0) * 100) / 100, doses: b.length,
      correction: b.some(e => num(e.correctionDose) > 0), extra: b.some(e => num(e.extraDose) > 0), eatingOut: b.some(e => !!e.carbsUnknown), activities: a
    };
  });
  const groups = LOW_GROUPS.map(id => {
    const n = lows.filter(l => l.group === id).length;
    return { id, n, hours: hours[id], perDay: hours[id] > 0 ? (n / hours[id]) * 24 : null, enough: n >= RATE_MIN_LOWS && hours[id] >= RATE_MIN_HOURS };
  });
  const comparable = groups.filter(g => g.enough).sort((a, b) => b.perDay - a.perDay);
  const after = lows.filter(l => l.doses > 0);
  const total = LOW_GROUPS.reduce((s, id) => s + hours[id], 0);
  return {
    days: total / 24, lows: lows.slice().reverse(), groups,
    parts: DAY_PARTS.map(([label]) => ({ label, n: lows.filter(l => l.part === label).length })),
    bolus: { n: after.length, stacked: after.filter(l => l.doses > 1).length, correction: after.filter(l => l.correction).length, extra: after.filter(l => l.extra).length, eatingOut: after.filter(l => l.eatingOut).length },
    perWeek: total > 0 ? (lows.length / (total / 24)) * 7 : 0,
    top: comparable.length > 1 ? comparable[0].id : null   // null: nothing to compare it with yet
  };
}
