// Bolus over time (2.132.0; ranges and summary 2.133.0): total bolus per day, its 7-day average and the change.
import test from "node:test";
import assert from "node:assert/strict";
import { bolusOverTime, bolusRangeId, hasAnyBolus, BOLUS_RANGES, DEFAULT_BOLUS_RANGE } from "../../js/bolus-trend.js";
import { buildTrendBuckets } from "../../js/calc.js";

const NOW = new Date(2026, 11, 11, 20, 0).getTime();
const at = (daysAgo, h = 13) => new Date(2026, 11, 11 - daysAgo, h, 0).getTime();
const m = (id, ts, mealDose, correctionDose = 0, over = {}) => ({ id, ts, totalCarbs: 40, mealDose, correctionDose, noInsulin: false, items: [], ...over });

test("ranges match the FreeStyle reports: 7, 14, 30, 60, 90 days, 6 months, 1 year; 14 days by default", () => {
  assert.deepEqual(BOLUS_RANGES.map(r => r.days), [7, 14, 30, 60, 90, 182, 365]);
  assert.equal(DEFAULT_BOLUS_RANGE, "14");
  assert.equal(bolusRangeId("30"), "30");
  assert.equal(bolusRangeId("180"), "182");   // 2.132.0's 6 months
  assert.equal(bolusRangeId("all"), "365");
  assert.equal(bolusRangeId(null), "14");
});

test("a day's total is meal + correction insulin; basal and activity never count", () => {
  const h = [
    m("a", at(2, 8), 3), m("b", at(2, 13), 4, 1.5), m("c", at(2, 19), 5),
    { id: "bas", ts: at(2, 22), entryType: "basal", basalDose: 18, mealDose: 0, correctionDose: 0, totalCarbs: 0 },
    { id: "act", ts: at(2, 17), entryType: "activity", durationMin: 40, mealDose: 0, correctionDose: 0, totalCarbs: 0 },
    m("d", at(1, 13), 6)
  ];
  const r = bolusOverTime(h, { days: 30, nowMs: NOW });
  assert.deepEqual(r.days.map(d => d.dose), [13.5, 6]);
  assert.equal(r.days[0].corr, 1.5);
});

test("same day totals as the Daily insulin dose chart (one definition)", () => {
  const h = [m("a", at(5), 4, -1), m("b", at(5, 19), 3, 2), m("c", at(3), 7), m("d", at(1), 2.5, 0.5)];
  const r = bolusOverTime(h, { days: 14, nowMs: NOW });
  const { buckets } = buildTrendBuckets(h, 15, NOW);
  assert.deepEqual(r.days.map(d => d.dose), buckets.slice(0, -1).filter(b => b.entries > 0).map(b => b.dose));
  assert.equal(r.days[0].dose, 8);   // a reduction comes off the meal side: 4 - 1 + 3 + 2
});

test("N completed days: today is left out, unlogged days are gaps, not zeros", () => {
  const h = [m("a", at(7), 10), m("old", at(8), 50), m("b", at(1), 20), m("today", at(0, 9), 99)];
  const r = bolusOverTime(h, { days: 7, nowMs: NOW });
  assert.equal(r.all.length, 7);
  assert.equal(r.all.filter(d => d.logged).length, 2);
  assert.deepEqual(r.days.map(d => d.dose), [10, 20]);
  assert.equal(r.avg, 15);
  assert.equal(r.endKey, new Date(2026, 11, 10).getTime());
});

test("7-day average: only where the window has 3 logged days, looking back past the left edge", () => {
  const h = [];
  for (let d = 40; d >= 1; d--) h.push(m("x" + d, at(d), d <= 7 ? 20 : 10));   // 10 u/day, then 20 u/day for the last week
  const r = bolusOverTime(h, { days: 14, nowMs: NOW });
  assert.equal(r.rolling.length, 14);   // the previous period fills the first windows
  assert.equal(r.first.avg, 10);
  assert.equal(r.last.avg, 20);
  assert.equal(r.highest.dose, 20);
});

test("change compares with the previous period of the same length", () => {
  const h = [];
  for (let d = 28; d >= 1; d--) h.push(m("x" + d, at(d), d <= 14 ? 22 : 20));
  const r = bolusOverTime(h, { days: 14, nowMs: NOW });
  assert.equal(r.prevAvg, 20);
  assert.equal(Math.round(r.change * 100), 10);
  const few = bolusOverTime([m("a", at(20), 5), m("b", at(3), 5), m("c", at(2), 5)], { days: 14, nowMs: NOW });
  assert.equal(few.prevAvg, null);   // one day before isn't a period to compare with
  assert.equal(few.change, null);
});

test("nothing to draw for an empty or one-day log; hasAnyBolus ignores basal", () => {
  assert.equal(bolusOverTime([], { nowMs: NOW }).hasData, false);
  assert.equal(bolusOverTime([m("a", at(2), 4)], { nowMs: NOW }).hasData, false);
  assert.equal(hasAnyBolus([{ id: "b", ts: at(3), entryType: "basal", basalDose: 10 }], NOW), false);
  assert.equal(hasAnyBolus([m("a", at(300), 4)], NOW), true);
});
