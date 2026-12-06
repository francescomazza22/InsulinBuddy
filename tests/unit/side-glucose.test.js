import test from "node:test";
import assert from "node:assert/strict";
import { sideEvents, sidePoints, sideSummary, SIDE_HOURS } from "../../js/side-glucose.js";
import { makeBasalEntry } from "../../js/history.js";
import { makeActivityEntry } from "../../js/activity.js";

const NOW = Date.UTC(2026, 11, 6, 12, 0), MIN = 60000;
const meal = (ts, o = {}) => ({ id: "m" + ts, ts, totalCarbs: 50, mealDose: 4, correctionDose: 0, items: [{}], ...o });

test("marks meals, corrections and treated lows in the last 3 hours; skips basal, activity and older entries", () => {
  const history = [
    meal(NOW - 30 * MIN, { totalCarbs: 52, mealDose: 4.5, correctionDose: 0.5 }),
    meal(NOW - 60 * MIN, { totalCarbs: 0, mealDose: 0, correctionDose: 1.5, mealType: "correction" }),
    meal(NOW - 90 * MIN, { totalCarbs: 15, mealDose: 0, noInsulin: true }),
    meal(NOW - 200 * MIN),                                                     // older than 3 h
    meal(NOW - 20 * MIN, { totalCarbs: 0, mealDose: 0 }),                      // nothing to mark
    makeBasalEntry({ units: 18, ts: NOW - 10 * MIN, slot: "pm", now: NOW }),
    makeActivityEntry({ type: "run", minutes: 30, intensity: "moderate", ts: NOW - 40 * MIN, now: NOW })
  ];
  const ev = sideEvents(history, { now: NOW });
  assert.deepEqual(ev.map(e => [e.t, e.carbs, e.units, e.low]), [
    [NOW - 90 * MIN, 15, 0, true],
    [NOW - 60 * MIN, 0, 1.5, false],
    [NOW - 30 * MIN, 52, 5, false]
  ]);
  assert.equal(sideSummary(ev), `67 g carbs · 6.5 u insulin in the last ${SIDE_HOURS} hours`);
});

test("a negative correction lowers the shown insulin but never below 0; a best guess is flagged", () => {
  const ev = sideEvents([meal(NOW - 5 * MIN, { mealDose: 1, correctionDose: -2, carbsUnknown: true })], { now: NOW });
  assert.equal(ev[0].units, 0);
  assert.equal(ev[0].guess, true);
});

test("readings: only the window, sorted, nonsense dropped", () => {
  const pts = sidePoints([{ sgv: 120, date: NOW - MIN }, { sgv: 100, date: NOW - 4 * 3600_000 }, { sgv: 0, date: NOW - 2 * MIN }, { sgv: 110, date: NOW - 10 * MIN }, { date: NOW }], { now: NOW });
  assert.deepEqual(pts, [{ t: NOW - 10 * MIN, sgv: 110 }, { t: NOW - MIN, sgv: 120 }]);
});

test("summary is null with nothing logged and leaves out a zero part", () => {
  assert.equal(sideSummary([]), null);
  assert.equal(sideSummary([{ carbs: 0, units: 2 }]), `2 u insulin in the last ${SIDE_HOURS} hours`);
});
