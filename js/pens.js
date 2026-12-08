// Insulin pens (2.87.0): how many units are left in the pen in use, for the bolus (meal and correction) pen and the
// basal pen. Nothing is stored per dose: units left are worked out from the log every time, so an edited, deleted,
// undone or synced dose is counted correctly without any bookkeeping. A pen is only { size, when it was started and
// how many units it had then, priming per injection }. This never changes a dose and is never sent anywhere.

import { isBasalEntry, isNonMealEntry } from "./history.js";

export const PEN_KINDS = ["bolus", "basal"];
export const PEN_SIZES = [300, 450, 600, 900];   // 3 mL U-100, 1.5 mL U-300, 3 mL U-200, 3 mL U-300
export const PEN_MAX_UNITS = 3000;
export const PEN_PRIME_MAX = 10;
export const PEN_ALERT_MAX = 30;   // 2.124.0: warn when fewer than this many days are left (0 = no days warning)
export const PEN_DEFAULT = { enabled: false, capacity: 300, prime: 0, startedAt: null, startUnits: null, discardDays: null, insulin: null, alertDays: 3 };
export const PENS_DEFAULTS = { bolus: { ...PEN_DEFAULT }, basal: { ...PEN_DEFAULT } };

const DAY = 86400000;
const num = v => { const n = typeof v === "string" ? Number(v.trim().replace(",", ".")) : v; return typeof n === "number" && isFinite(n) ? n : NaN; };
const r2 = n => Math.round(n * 100) / 100;

/** A pen setting cleaned up: odd or missing values fall back to the defaults, so nothing strange can reach the maths. */
export function penRule(p) {
  const o = p && typeof p === "object" ? p : {};
  const cap = num(o.capacity), prime = num(o.prime), started = num(o.startedAt), su = num(o.startUnits), dd = num(o.discardDays), ad = num(o.alertDays);
  const capacity = cap >= 1 && cap <= PEN_MAX_UNITS ? Math.round(cap) : PEN_DEFAULT.capacity;
  return {
    enabled: o.enabled === true,
    capacity,
    prime: prime >= 0 && prime <= PEN_PRIME_MAX ? r2(prime) : PEN_DEFAULT.prime,   // 2.93.1: the app counts none (see penStatusFor)
    startedAt: started > 0 ? started : null,
    startUnits: su >= 0 && su <= capacity ? r2(su) : null,   // null means a full pen (the size)
    discardDays: dd >= 1 && dd <= 365 ? Math.round(dd) : null,
    alertDays: Number.isInteger(ad) && ad >= 0 && ad <= PEN_ALERT_MAX ? ad : PEN_DEFAULT.alertDays,
    insulin: typeof o.insulin === "string" && /^[a-z-]{1,20}$/.test(o.insulin) ? o.insulin : null   // 2.89.1: the basal insulin in this pen
  };
}
/** Both pens cleaned up. */
export function pensRule(p) {
  const o = p && typeof p === "object" ? p : {};
  return { bolus: penRule(o.bolus), basal: penRule(o.basal) };
}

/** Units one log entry took from a pen of this kind (0 if it didn't use that pen). Bolus is what was injected: meal plus
 *  correction dose, never below zero; a treated low, basal and activity take nothing from it. */
export function penDoseOf(entry, kind) {
  if (!entry || typeof entry.ts !== "number") return 0;
  if (kind === "basal") return isBasalEntry(entry) && entry.basalDose > 0 ? Number(entry.basalDose) : 0;
  if (isNonMealEntry(entry) || entry.noInsulin) return 0;
  const u = (Number(entry.mealDose) || 0) + (Number(entry.correctionDose) || 0);
  return u > 0 ? u : 0;
}

// Whether a dose came out of a pen started at `startedAt`. A basal dose's time is picked to the minute, so a dose taken in
// the same minute as the start is decided by when it was LOGGED (its id is "h-<logged ms>"): logged after tapping New pen
// means the new pen, logged before (the last dose of the old pen, then New pen) means the old one.
const MIN = 60000;
export function inPen(e, startedAt) {
  if (e.ts >= startedAt) return e.ts >= startedAt + MIN || !(loggedAt(e) < startedAt);
  if (Math.floor(e.ts / MIN) !== Math.floor(startedAt / MIN)) return false;
  return loggedAt(e) >= startedAt;
}
const loggedAt = e => { const m = /^h-(\d{12,})$/.exec(String(e && e.id || "")); return m ? Number(m[1]) : NaN; };

/** Starting a new full pen now (or at `at`). */
export function newPen(rule, at = Date.now()) {
  return { ...penRule(rule), enabled: true, startedAt: at, startUnits: null };
}
/** Saying "this pen has N units in it right now" (a pen already half used when tracking starts, or a correction). */
export function setUnitsLeft(rule, units, at = Date.now()) {
  const r = penRule(rule);
  const n = num(units);
  if (!(n >= 0) || n > r.capacity) return null;
  return { ...r, enabled: true, startedAt: at, startUnits: r2(n) };
}

/**
 * What is left in the pen: { tracking, left, used, priming, injections, startedAt, daysInUse, perDay, daysLeft, typical,
 * low, empty, expired, reason }. `left` can go below 0 when more was logged than the pen holds (the pen was changed and
 * nobody said so); `empty` is then true. `perDay` is the average use (priming included) over the last 7 days of the log,
 * whichever pen it came from; `daysLeft` is null until there is something to average. `typical` is the dose to expect
 * next (the usual basal if given, else the median of the last 10 doses). `low` when the pen can't cover the typical dose
 * plus priming, or has fewer days left than `alertDays` (3 unless set; 0 = only the can't-cover warning).
 */
export function penStatus(rule, history, { kind = "bolus", now = Date.now(), usual = null, match = null } = {}) {
  const r = penRule(rule);
  if (!r.enabled || r.startedAt == null) return { tracking: false, rule: r };
  const start = r.startUnits == null ? r.capacity : r.startUnits;
  let used = 0, injections = 0;
  const recent = [];   // [ts, units] of this kind, for the rate and the typical dose
  for (const e of history || []) {
    const u = penDoseOf(e, kind);
    if (!(u > 0) || e.ts > now) continue;
    if (match && !match(e)) continue;   // 2.89.1: a dose of another basal insulin came out of another pen
    if (inPen(e, r.startedAt)) { used += u; injections++; }
    if (e.ts >= now - 30 * DAY) recent.push([e.ts, u]);
  }
  const priming = injections * r.prime;
  const left = r2(start - used - priming);
  recent.sort((a, b) => b[0] - a[0]);
  // Rate over the last 7 days, or since the first dose of this kind if the log is younger than that (at least a day).
  const week = recent.filter(([t]) => t >= now - 7 * DAY);
  let perDay = null;
  if (week.length) {
    // A full week when the log goes back further; else the whole days since the first dose (6.5 days of twice-daily doses is 7 days)
    const older = recent.length > week.length;
    const span = older ? 7 * DAY : Math.max(1, Math.min(7, Math.ceil((now - week[week.length - 1][0]) / DAY))) * DAY;
    perDay = r2(week.reduce((s, [, u]) => s + u + r.prime, 0) / (span / DAY));
  }
  const last10 = recent.slice(0, 10).map(([, u]) => u).sort((a, b) => a - b);
  const median = last10.length ? (last10.length % 2 ? last10[(last10.length - 1) / 2] : (last10[last10.length / 2 - 1] + last10[last10.length / 2]) / 2) : null;
  const typical = usual > 0 ? r2(usual) : median != null ? r2(median) : null;
  const daysLeft = perDay > 0 && left > 0 ? Math.floor((left / perDay) * 10) / 10 : left <= 0 ? 0 : null;
  const daysInUse = Math.max(0, Math.floor((now - r.startedAt) / DAY));
  const empty = left <= 0;
  const short = typical != null && left < typical + r.prime;
  const fewDays = r.alertDays > 0 && daysLeft != null && daysLeft < r.alertDays;   // 2.124.0: his own number of days
  const expired = r.discardDays != null && now - r.startedAt >= r.discardDays * DAY;
  const reason = empty ? "empty" : short ? "short" : fewDays ? "days" : expired ? "expired" : null;
  return {
    tracking: true, rule: r, start, left, used: r2(used), priming: r2(priming), injections, startedAt: r.startedAt,
    daysInUse, perDay, daysLeft, typical, low: empty || short || fewDays, empty, expired, reason
  };
}

const fu = n => String(Math.round(n));
const fd = n => (n >= 10 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));

/** "186u left" (whole units: a pen dial can't show more), never below 0. */
export function leftText(s) {
  if (!s || !s.tracking) return "";
  return s.empty ? "probably empty" : `${fu(Math.max(0, Math.floor(s.left)))}u left`;
}
/** One plain line about a pen, e.g. "186u left, about 12 days" or "8u left: not enough for a 12u dose". */
export function penSummary(s) {
  if (!s || !s.tracking) return "";
  if (s.empty) return `Probably empty: ${fu(s.used + s.priming)}u used of ${fu(s.start)}u. Start a new pen.`;
  const left = leftText(s);
  if (s.reason === "short") return `${left}: not enough for a ${fd(s.typical)}u dose${s.rule.prime ? ` plus ${fd(s.rule.prime)}u priming` : ""}.`;
  const days = s.daysLeft == null ? "" : s.daysLeft < 1 ? ", less than a day" : `, about ${fd(s.daysLeft)} ${s.daysLeft === 1 ? "day" : "days"}`;
  const exp = s.expired ? ` In use ${s.daysInUse} days: past your ${s.rule.discardDays}-day limit.` : "";
  return `${left}${days}.${exp}`;
}
/** What a dose about to be taken does to the pen: null with nothing to say, else { ok, text }. */
export function afterDose(s, units) {
  if (!s || !s.tracking || !(units > 0)) return null;
  const need = units + s.rule.prime;
  const after = s.left - need;
  if (s.empty) return { ok: false, text: "Your pen is probably empty." };
  if (after < 0) return { ok: false, text: `Your pen has about ${fu(Math.max(0, Math.floor(s.left)))}u left, less than this dose${s.rule.prime ? ` plus ${fd(s.rule.prime)}u priming` : ""}.` };
  // `short` (2.107.0) fits beside the usual-dose hint on a phone: "Pen 175u → 158u"
  return { ok: true, text: `Pen: ${fu(Math.floor(s.left))}u left, about ${fu(Math.floor(after))}u after this dose${s.rule.prime ? ` and ${fd(s.rule.prime)}u priming` : ""}.`,
    short: `Pen ${fu(Math.floor(s.left))}u \u2192 ${fu(Math.floor(after))}u${s.rule.prime ? " with priming" : ""}` };
}
