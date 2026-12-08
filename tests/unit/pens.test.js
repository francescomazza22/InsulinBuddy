import test from "node:test";
import assert from "node:assert/strict";
import { penRule, pensRule, penDoseOf, newPen, setUnitsLeft, penStatus, penSummary, afterDose, leftText, PEN_DEFAULT } from "../../js/pens.js";
import { makeBasalEntry } from "../../js/history.js";
import { normalizeState } from "../../js/state.js";

const DAY = 86400000;
const NOW = Date.UTC(2026, 10, 29, 20, 0);
const meal = (ts, mealDose, correctionDose = 0, extra = {}) => ({ id: `m${ts}`, ts, mealType: "lunch", items: [], totalCarbs: 40, mealDose, correctionDose, noInsulin: false, ...extra });
const basal = (ts, units) => makeBasalEntry({ units, ts, slot: "pm", now: ts });

test("pen settings: odd values fall back to defaults; decimal commas read", () => {
  assert.deepEqual(penRule(null), PEN_DEFAULT);
  assert.deepEqual(penRule({ enabled: "yes", capacity: -5, prime: 50, startedAt: "x", startUnits: 9999, discardDays: 0 }), PEN_DEFAULT);
  const r = penRule({ enabled: true, capacity: "450", prime: "1,5", startedAt: NOW, startUnits: "120,5", discardDays: "28" });
  assert.deepEqual(r, { enabled: true, capacity: 450, prime: 1.5, startedAt: NOW, startUnits: 120.5, discardDays: 28, insulin: null, alertDays: 3 });
  assert.equal(penRule({ capacity: 300, startUnits: 301 }).startUnits, null, "can't hold more than the pen size");
  assert.deepEqual(Object.keys(pensRule({})), ["bolus", "basal"]);
});

test("which doses come out of which pen", () => {
  assert.equal(penDoseOf(meal(1, 4, 1.5), "bolus"), 5.5);
  assert.equal(penDoseOf(meal(1, 4, -1), "bolus"), 3, "a reduction lowers what was injected");
  assert.equal(penDoseOf(meal(1, 1, -3), "bolus"), 0, "never below zero");
  assert.equal(penDoseOf(meal(1, 3, 0, { noInsulin: true }), "bolus"), 0, "a treated low takes nothing");
  assert.equal(penDoseOf(basal(1, 14), "bolus"), 0, "basal never comes out of the bolus pen");
  assert.equal(penDoseOf(basal(1, 14), "basal"), 14);
  assert.equal(penDoseOf(meal(1, 4), "basal"), 0, "a bolus never comes out of the basal pen");
  assert.equal(penDoseOf({ ts: 1, entryType: "activity", mealDose: 0, correctionDose: 0 }, "bolus"), 0);
});

test("units left = pen size − doses since the pen started − priming per injection", () => {
  const pen = newPen({ capacity: 300, prime: 2 }, NOW - 3 * DAY);
  const h = [
    meal(NOW - 4 * DAY, 10),                 // before this pen: the old pen's
    meal(NOW - 2 * DAY, 6, 1), meal(NOW - DAY, 5), basal(NOW - DAY, 14), meal(NOW - 3600000, 4.5),
    meal(NOW + 3600000, 99)                  // in the future: not counted
  ];
  const s = penStatus(pen, h, { kind: "bolus", now: NOW });
  assert.equal(s.injections, 3);
  assert.equal(s.used, 16.5);
  assert.equal(s.priming, 6);
  assert.equal(s.left, 300 - 16.5 - 6);
  assert.equal(leftText(s), "277u left");
  const b = penStatus(newPen({ capacity: 450, prime: 0 }, NOW - 3 * DAY), h, { kind: "basal", now: NOW });
  assert.equal(b.left, 436);
});

test("off or never started means not tracking", () => {
  assert.equal(penStatus({ enabled: false, startedAt: NOW }, [], { now: NOW }).tracking, false);
  assert.equal(penStatus({ enabled: true }, [], { now: NOW }).tracking, false);
});

test("a pen already in use: units left set by hand, then counted down", () => {
  const pen = setUnitsLeft({ capacity: 300, prime: 2 }, "40", NOW - DAY);
  assert.equal(pen.startUnits, 40);
  assert.equal(setUnitsLeft({ capacity: 300 }, 400, NOW), null, "more than the pen holds is refused");
  assert.equal(setUnitsLeft({ capacity: 300 }, "abc", NOW), null);
  const s = penStatus(pen, [meal(NOW - 3600000, 8)], { now: NOW });
  assert.equal(s.left, 30);
});

test("edits and deletes are counted with no bookkeeping: units left always come from the log", () => {
  const pen = newPen({ capacity: 300, prime: 2 }, NOW - DAY);
  const m = meal(NOW - 3600000, 8);
  const h = [m];
  assert.equal(penStatus(pen, h, { now: NOW }).left, 290);
  m.mealDose = 3;
  assert.equal(penStatus(pen, h, { now: NOW }).left, 295);
  h.length = 0;
  assert.equal(penStatus(pen, h, { now: NOW }).left, 300);
});

test("days left from the last 7 days' use, priming included", () => {
  const h = [];
  for (let d = 0; d < 7; d++) h.push(basal(NOW - d * DAY - 3600000, 10), basal(NOW - d * DAY - 13 * 3600000, 10));
  const s = penStatus(newPen({ capacity: 300, prime: 2 }, NOW - 2 * DAY), h, { kind: "basal", now: NOW });
  // 14 doses x 12u over 7 days = 24u a day; 4 injections since the pen started (48u) -> 252u left, 10.5 days
  assert.equal(s.perDay, 24);
  assert.equal(s.left, 252);
  assert.equal(s.daysLeft, 10.5);
  assert.equal(s.low, false);
  assert.equal(penSummary(s), "252u left, about 11 days.");
});

test("low when the pen can't cover the usual dose plus priming, or under 3 days are left", () => {
  const h = [basal(NOW - 3600000, 14)];
  const short = penStatus(setUnitsLeft({ capacity: 300, prime: 2 }, 28, NOW - 2 * 3600000), h, { kind: "basal", now: NOW, usual: 14 });
  assert.equal(short.left, 12);
  assert.equal(short.low, true);
  assert.equal(short.reason, "short");
  assert.equal(penSummary(short), "12u left: not enough for a 14u dose plus 2u priming.");
  const empty = penStatus(setUnitsLeft({ capacity: 300, prime: 2 }, 10, NOW - 2 * 3600000), h, { kind: "basal", now: NOW });
  assert.equal(empty.empty, true);
  assert.equal(leftText(empty), "probably empty");
  assert.match(penSummary(empty), /^Probably empty/);
});

test("past the throw-away limit is flagged", () => {
  const s = penStatus({ ...newPen({ capacity: 300, prime: 0 }, NOW - 29 * DAY), discardDays: 28 }, [], { now: NOW });
  assert.equal(s.expired, true);
  assert.equal(s.daysInUse, 29);
  assert.match(penSummary(s), /past your 28-day limit/);
});

test("what a dose about to be taken does to the pen", () => {
  const s = penStatus(setUnitsLeft({ capacity: 300, prime: 2 }, 20, NOW - 1000), [], { kind: "basal", now: NOW });
  assert.deepEqual(afterDose(s, 14), { ok: true, text: "Pen: 20u left, about 4u after this dose and 2u priming.", short: "Pen 20u \u2192 4u with priming" });
  assert.equal(afterDose(s, 19).ok, false);
  assert.equal(afterDose(s, 0), null);
  assert.equal(afterDose({ tracking: false }, 5), null);
});

test("pens survive a saved state with only part of the setting", () => {
  const defaults = () => ({ settings: { pens: { bolus: { ...PEN_DEFAULT }, basal: { ...PEN_DEFAULT } }, insulinModel: {}, carbAbsorptionMinutes: {}, basalActivity: {}, basalBaseline: {}, calories: {} }, library: [], recipes: [], history: [] });
  const st = normalizeState({ settings: { pens: { bolus: { enabled: true, startedAt: NOW } } } }, defaults);
  assert.equal(st.settings.pens.bolus.startedAt, NOW);
  assert.deepEqual(st.settings.pens.basal, PEN_DEFAULT);
});

test("same minute as New pen: decided by when the dose was logged", () => {
  const start = Date.UTC(2026, 10, 29, 20, 15, 40);
  const minute = Date.UTC(2026, 10, 29, 20, 15);   // the basal sheet picks times to the minute
  const lastOfOld = makeBasalEntry({ units: 14, ts: minute, slot: "pm", now: start - 20000 });   // logged, then New pen
  const firstOfNew = makeBasalEntry({ units: 14, ts: minute, slot: "pm", now: start + 20000 });  // New pen, then logged
  const pen = newPen({ capacity: 300, prime: 2 }, start);
  assert.equal(penStatus(pen, [lastOfOld], { kind: "basal", now: start + 60000 }).left, 300);
  assert.equal(penStatus(pen, [firstOfNew], { kind: "basal", now: start + 60000 }).left, 284);
  const mealBefore = meal(start - 10000, 5);   // exact times: before the start is the old pen
  mealBefore.id = `h-${start - 10000}`;
  assert.equal(penStatus(pen, [mealBefore], { now: start + 60000 }).left, 300);
});

test("2.124.0: the days-left warning uses the user's own number of days (0 = off); default stays 3", () => {
  assert.equal(penRule({}).alertDays, 3);
  assert.equal(penRule({ alertDays: "7" }).alertDays, 7);
  assert.equal(penRule({ alertDays: "0" }).alertDays, 0);
  assert.equal(penRule({ alertDays: 99 }).alertDays, 3);   // out of range: the default
  assert.equal(penRule({ alertDays: "2,5" }).alertDays, 3); // whole days only
  // 73u left, 28u a day over the last week: about 2.6 days
  const hist = []; for (let d = 1; d <= 7; d++) hist.push(basal(NOW - d * DAY + 3600000, 28));
  const pen = { ...newPen({ capacity: 300 }, NOW - 8 * DAY), startUnits: 269 };
  const at = days => penStatus({ ...pen, alertDays: days }, hist, { kind: "basal", now: NOW, usual: 28 });
  assert.equal(at(3).reason, "days");
  assert.equal(at(2).reason, null);
  assert.equal(at(2).low, false);
  assert.equal(at(0).reason, null);
  assert.equal(at(5).reason, "days");
  // a pen that can't cover the next dose still warns, whatever the setting
  const short = penStatus({ ...pen, startUnits: 220, alertDays: 0 }, hist, { kind: "basal", now: NOW, usual: 28 });
  assert.equal(short.reason, "short");
});
