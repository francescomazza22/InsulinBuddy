// Bolus over time (2.132.0): total bolus per day over months, and its 7-day average.
import test from "node:test";
import assert from "node:assert/strict";
import { bolusOverTime, daysSinceFirst, BOLUS_RANGES } from "../../js/bolus-trend.js";
import { buildTrendBuckets } from "../../js/calc.js";

const NOW = new Date(2026, 11, 11, 20, 0).getTime();
const at = (daysAgo, h = 13) => new Date(2026, 11, 11 - daysAgo, h, 0).getTime();
const m = (id, ts, mealDose, correctionDose = 0, over = {}) => ({ id, ts, totalCarbs: 40, mealDose, correctionDose, noInsulin: false, items: [], ...over });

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
  const { buckets } = buildTrendBuckets(h, 14, NOW);
  const fromChart = buckets.slice(0, -1).filter(b => b.entries > 0).map(b => b.dose);
  assert.deepEqual(r.days.map(d => d.dose), fromChart);
  assert.equal(r.days[0].dose, 8);   // a reduction comes off the meal side: 4 - 1 + 3 + 2
});

test("unlogged days are gaps, not zeros, and today is left out", () => {
  const h = [m("a", at(10), 10), m("b", at(1), 20), m("today", at(0, 9), 99)];
  const r = bolusOverTime(h, { days: 30, nowMs: NOW });
  assert.deepEqual(r.days.map(d => d.dose), [10, 20]);
  assert.equal(r.avg, 15);
  assert.ok(!r.days.some(d => d.dose === 99));
});

test("7-day average: only where the window has at least 3 logged days", () => {
  const h = [];
  for (let d = 20; d >= 1; d--) h.push(m("x" + d, at(d), d <= 7 ? 20 : 10));   // 10 u/day, then 20 u/day for the last week
  const r = bolusOverTime(h, { days: 30, nowMs: NOW });
  assert.equal(r.days.length, 20);
  assert.equal(r.rolling.length, 18);   // the first two days have fewer than 3 in their window
  assert.equal(r.first.avg, 10);
  assert.equal(r.last.avg, 20);
  assert.equal(r.highest.dose, 20);
});

test("All starts at the first meal; ranges are listed", () => {
  const h = [m("a", at(400), 5), m("b", at(3), 5), { id: "bas", ts: at(900), entryType: "basal", basalDose: 10 }];
  assert.equal(daysSinceFirst(h, NOW), 401);
  const r = bolusOverTime(h, { days: null, nowMs: NOW });
  assert.equal(r.days.length, 2);
  assert.equal(r.spanDays, 400);
  assert.deepEqual(BOLUS_RANGES.map(x => x.id), ["90", "180", "365", "all"]);
});

test("empty or one-day logs say there's nothing to draw", () => {
  assert.equal(bolusOverTime([], { nowMs: NOW }).hasData, false);
  assert.equal(bolusOverTime([m("a", at(2), 4)], { nowMs: NOW }).hasData, false);
});
