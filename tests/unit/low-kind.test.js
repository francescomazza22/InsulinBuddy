// 2.154.0: carbs with no insulin that weren't for a low stay out of every low figure, and never bring insulin back.
import test from "node:test";
import assert from "node:assert/strict";
import { isLowTreatment, isPlainNoInsulin } from "../../js/low-kind.js";
import { buildMealEntry } from "../../js/core/meal-entry.js";
import { buildTrendBuckets, summarizeTrends, idealRatioByBracket } from "../../js/calc.js";
import { doseBadge, insulinStats } from "../../js/history.js";
import { eventKind } from "../../js/day-timeline.js";
import { lowTreatmentUsual } from "../../js/insights.js";
import { mergeMeals } from "../../js/merge-meals.js";
import { modeChipLabel, logButtonLabel } from "../../js/calc-labels.js";
import { sideEvents } from "../../js/side-glucose.js";

const now = Date.now(), H = 3600000;
const item = { refType: "food", refId: "g", name: "Gin & tonic", grams: 200, carbsPer100g: 10, kcalPer100g: 90, carbs: 20, kcal: 180 };
const make = (ts, notLow) => buildMealEntry({ now: new Date(ts), mealType: "snack", periodEntry: { name: "Evening" }, ratioEntry: { name: "Evening", ratio: 10 }, items: [item], eatingOut: false, noInsulin: true, notLow, computed: { mealDose: 0, correctionDose: 0 }, glucoseVal: null });
const drink = make(now - H, true), low = make(now - 2 * H, false);

test("saved apart; older entries stay treated lows", () => {
  assert.equal(drink.noInsulin, true); assert.equal(drink.notLow, true);
  assert.ok(!("notLow" in low));
  assert.ok(isPlainNoInsulin(drink) && !isLowTreatment(drink));
  assert.ok(isLowTreatment(low) && isLowTreatment({ noInsulin: true }));
  assert.ok(!isLowTreatment({ mealDose: 2 }) && !isPlainNoInsulin({ notLow: true }) && !isLowTreatment(null));
});
test("notLow never appears on an entry with insulin", () => {
  const e = buildMealEntry({ now: new Date(now), mealType: "snack", items: [item], eatingOut: false, noInsulin: false, notLow: true, computed: { mealDose: 2, correctionDose: 0 }, glucoseVal: null });
  assert.ok(!("notLow" in e));
});
test("low figures count only the low", () => {
  const { buckets, inRange, todayKey } = buildTrendBuckets([drink, low], 3);
  assert.equal(summarizeTrends(buckets, inRange, todayKey).lows, 1);
  assert.equal(buckets.reduce((s, b) => s + b.lowCarbs, 0), 20);
  assert.equal(buckets.reduce((s, b) => s + b.mealCarbs, 0), 20);
  assert.equal(insulinStats([drink, low], now - 24 * H).lowsTreated, 1);
  assert.equal(lowTreatmentUsual([drink, low]).n, 1);
  assert.equal(eventKind(drink), "meal"); assert.equal(eventKind(low), "low");
});
test("the ideal ratio ignores a drink after a meal, but still counts a low treatment", () => {
  const meal = { id: "m", ts: now - 3 * H, mealType: "lunch", items: [item], totalCarbs: 50, mealDose: 5, correctionDose: 0, ratioLabel: "Lunch", ratioValue: 10 };
  const ideal = x => idealRatioByBracket([meal, x], { timeRatios: [{ name: "Lunch", ratio: 10 }] }).rows[0].ideal;
  assert.equal(ideal(drink), 10); assert.equal(ideal(low), 14);
});
test("words, badge and merging", () => {
  assert.equal(modeChipLabel({ noInsulinOn: true, notLow: true }), "No insulin");
  assert.equal(modeChipLabel({ noInsulinOn: true }), "Treating a low");
  assert.equal(logButtonLabel({ hasDose: true, noInsulinOn: true, notLow: true, carbs: 20 }), "Log 20g, no insulin");
  assert.equal(doseBadge(drink).main, "No insulin"); assert.equal(doseBadge(low).main, "Low treated");
  assert.equal(mergeMeals([drink, { ...drink, id: "x" }], { id: "z" }).notLow, true);
  assert.ok(!("notLow" in mergeMeals([drink, low], { id: "z" })));
});
