// 2.137.0: carbs and insulin on the Active insulin & carbs sheet's Glucose chart
import test from "node:test";
import assert from "node:assert/strict";
import { eventsBetween, glucoseAfter, dayTimeline } from "../../js/day-timeline.js";
import { makeActivityEntry } from "../../js/activity.js";

const MIN = 60000;
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const meal = (ts, over = {}) => ({ id: "m" + ts, ts, mealType: "lunch", items: [{ name: "Pasta", grams: 80, carbs: 56 }], totalCarbs: 56, mealDose: 5.5, correctionDose: 0.5, noInsulin: false, ...over });

test("only what was logged inside the window, oldest first, across midnight", () => {
  const history = [
    meal(at(14, 7, 30)),
    meal(at(13, 21)),                                                    // last night: inside a 12 h window ending 8:55
    { id: "b", ts: at(13, 22), entryType: "basal", basalDose: 14 },
    { id: "c", ts: at(14, 3), items: [], totalCarbs: 0, mealDose: 0, correctionDose: 1 },
    meal(at(13, 19)),                                                    // before the window
    meal(at(14, 9))                                                      // after it
  ];
  const ev = eventsBetween(history, at(13, 20, 55), at(14, 8, 55));
  assert.deepEqual(ev.map(e => e.kind), ["meal", "basal", "correction", "meal"]);
  assert.deepEqual(ev.map(e => e.t), [at(13, 21), at(13, 22), at(14, 3), at(14, 7, 30)]);
  assert.equal(ev[0].carbs, 56);
  assert.equal(ev[0].insulin, 6);           // meal + correction insulin
  assert.equal(ev[1].units, 14);
});

test("an activity still going at the window's start is kept", () => {
  const ride = makeActivityEntry({ type: "cycle", minutes: 40, intensity: "moderate", ts: at(14, 7, 40) });
  assert.equal(eventsBetween([ride], at(14, 8), at(14, 9)).length, 1);
  assert.equal(eventsBetween([ride], at(14, 8, 30), at(14, 9)).length, 0);
});

test("the Day view still sees the same events after the split", () => {
  const history = [meal(at(14, 7, 30)), { id: "b", ts: at(14, 22), entryType: "basal", basalDose: 14 }, meal(at(15, 7))];
  const d = dayTimeline(history, [], at(14, 12));
  assert.deepEqual(d.events.map(e => e.kind), ["meal", "basal"]);
  assert.equal(d.stats.carbs, 56);
});

test("glucose around a meal: at the time, highest, lowest and 2 hours later", () => {
  const t = at(14, 7, 30);
  const sorted = [];
  for (let m = -30; m <= 240; m += 5) sorted.push({ at: t + m * MIN, mgdl: m <= 0 ? 100 : m <= 60 ? 100 + m * 2 : m <= 150 ? 220 - (m - 60) * 1.5 : 85 });
  const g = glucoseAfter(sorted, t);
  assert.equal(g.at, 100);
  assert.equal(g.peak.mgdl, 220);
  assert.equal(g.peak.at, t + 60 * MIN);
  assert.equal(g.low.mgdl, 85);
  assert.equal(g.twoH, 220 - 60 * 1.5);
  // nothing past the 3 hours counts
  assert.ok(sorted.filter(r => r.at > t && r.at <= t + 180 * MIN).length === g.readings);
});

test("a meal from minutes ago has no 2-hour reading yet, and no readings give nulls", () => {
  const t = at(14, 8, 30), now = at(14, 8, 55);
  const sorted = [{ at: t, mgdl: 110 }, { at: t + 10 * MIN, mgdl: 130 }, { at: t + 25 * MIN, mgdl: 150 }];
  const g = glucoseAfter(sorted, t, { upTo: now });
  assert.equal(g.twoH, null);
  assert.equal(g.peak.mgdl, 150);
  const none = glucoseAfter([], t);
  assert.deepEqual([none.at, none.peak, none.low, none.twoH], [null, null, null, null]);
});
