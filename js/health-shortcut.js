// Apple Health through a Shortcut, run on the phone (2.108.0; batches and the once-a-day mode 2.109.0).
//
// A web app can't write to Apple Health, and Gluroo only writes the doses typed into Gluroo itself (everything that arrives
// through its Nightscout link is stored as "System" and never reaches Health). So, when this device has it switched on,
// Insulin Buddy opens a Shortcut and hands it the entries as text. Two Shortcuts, so the first one keeps working (2.109.1):
//   "each"    -> HEALTH_SHORTCUT_NAME, one entry:  { "bolus": 2.5, "basal": 0, "carbs": 27.3, "date": "2026-11-28 08:07:18" }
//   "nightly" -> HEALTH_DAILY_SHORTCUT_NAME, every entry not yet sent:  { "items": [ { ...same keys... }, ... ] }  oldest first
// Every key is always present so the Shortcut never meets a missing value. bolus = meal + correction units actually
// injected (a negative correction already came off the meal dose); 0 when "Treating a low". basal = long-acting units
// (basal entries only). carbs in grams, one decimal. date = the entry's own time in the phone's local time.
//
// When (per device, HEALTH_MODE_KEY): "each" = after every meal, correction or basal, that entry only; "nightly" = when the
// evening basal is logged, everything not yet sent (HEALTH_SENT_KEY remembers entry ids, in both modes), so entries logged on
// the iPad or PC, or while the Shortcut didn't run, go with the next batch. Look-back is capped at MAX_LOOKBACK_MS.

import { isLastBasalOfDay } from "./basal-insulin.js";

export const HEALTH_SHORTCUT_NAME = "Insulin Buddy to Health";              // one entry (2.108.0 format)
export const HEALTH_DAILY_SHORTCUT_NAME = "Insulin Buddy to Health Daily"; // a list of entries
export const HEALTH_MODE_KEY = "insulinBuddy.healthShortcut";   // "each" | "nightly"; absent = off. Off on every device by default.
export const HEALTH_SENT_KEY = "insulinBuddy.healthSent";        // { since, ids: { entryId: ts } }
export const MAX_LOOKBACK_MS = 3 * 86_400_000;
export const KEEP_SENT_MS = 5 * 86_400_000;
export const MAX_ITEMS = 80;

const r2 = n => Math.round(n * 100) / 100;
const r1 = n => Math.round(n * 10) / 10;
const num = v => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const pad = n => String(n).padStart(2, "0");

export function localStamp(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
export function startOfDay(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }

/** The mode stored on this device. 2.108.0 stored "1" for "after every dose". */
export function readMode(raw) { return raw === "nightly" ? "nightly" : raw === "each" || raw === "1" ? "each" : "off"; }

/** What goes to Health for one logged entry, or null when there is nothing to send. */
export function healthShortcutPayload(entry) {
  if (!entry || typeof entry.ts !== "number" || !Number.isFinite(entry.ts)) return null;
  if (entry.entryType === "activity") return null;   // Health already has the workout from the watch/phone
  let bolus = 0, basal = 0, carbs = 0;
  if (entry.entryType === "basal") basal = r2(num(entry.basalDose));
  else {
    if (!entry.noInsulin) bolus = r2(num(entry.mealDose) + num(entry.correctionDose));
    carbs = r1(num(entry.totalCarbs));
  }
  if (!(bolus > 0)) bolus = 0;
  if (!(basal > 0)) basal = 0;
  if (!(carbs > 0)) carbs = 0;
  if (!bolus && !basal && !carbs) return null;
  return { bolus, basal, carbs, date: localStamp(entry.ts) };
}

/** Reads the sent record; anything broken counts as "nothing sent yet". */
export function readSent(raw) {
  try {
    const v = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (v && typeof v === "object" && Number.isFinite(v.since) && v.ids && typeof v.ids === "object") return { since: v.since, ids: { ...v.ids } };
  } catch (e) { /* fall through */ }
  return null;
}

/** Entries not yet sent, oldest first. With no record yet, starts at the beginning of today (never back-fills old history). */
export function pendingForHealth(history, sent, now = Date.now()) {
  const since = Math.max(sent ? sent.since : startOfDay(now), now - MAX_LOOKBACK_MS);
  const ids = (sent && sent.ids) || {};
  return (history || [])
    .filter(e => e && typeof e.id === "string" && typeof e.ts === "number" && e.ts >= since && e.ts <= now + 5 * 60000 && !ids[e.id] && healthShortcutPayload(e))
    .sort((a, b) => a.ts - b.ts)
    .slice(0, MAX_ITEMS);
}

/** The record after these entries went out; old ids are dropped. */
export function markSent(sent, entries, now = Date.now()) {
  const out = { since: sent ? sent.since : startOfDay(now), ids: { ...((sent && sent.ids) || {}) } };
  for (const e of entries) out.ids[e.id] = e.ts;
  for (const [id, ts] of Object.entries(out.ids)) if (!(ts >= now - KEEP_SENT_MS)) delete out.ids[id];
  return out;
}

/** In "nightly" mode the batch goes when the last basal of the day is logged: the evening one when basal is taken twice a
 *  day, any basal dose when it is taken once a day (2.112.0; `plan` is settings.basalPlan). */
export function triggersSend(mode, entry, plan = null) {
  if (!entry) return false;
  if (mode === "each") return !!healthShortcutPayload(entry);
  if (mode === "nightly") return isLastBasalOfDay(entry, plan);
  return false;
}

const runUrl = (name, payload) => `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${encodeURIComponent(JSON.stringify(payload))}`;

/** "After every dose": runs the first Shortcut with ONE entry, or null when there is nothing to send. */
export function healthShortcutUrl(entry, name = HEALTH_SHORTCUT_NAME) {
  const p = healthShortcutPayload(entry);
  return p ? runUrl(name, p) : null;
}

/** "Once a day": runs the Daily Shortcut with every entry given, or null when there is nothing to send. */
export function healthBatchUrl(entries, name = HEALTH_DAILY_SHORTCUT_NAME) {
  const items = (entries || []).map(healthShortcutPayload).filter(Boolean);
  return items.length ? runUrl(name, { items }) : null;
}
