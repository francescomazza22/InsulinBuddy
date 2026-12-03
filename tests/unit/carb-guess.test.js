// Best-guess carbs (2.104.0): a meal logged with its carbs marked as a guess. The flag must never change a dose, a Nightscout
// payload or a total; it only lets the ratio and glucose statistics leave those meals out.
import test from "node:test";
import assert from "node:assert/strict";
import { isCarbGuess, keepGuessFlag, guessSkip, anySkip, guessSummary, GUESS_FILTERS, DEFAULT_GUESS_FILTER } from "../../js/carb-guess.js";
import { buildMealEntry } from "../../js/core/meal-entry.js";
import { buildTrendBuckets, idealRatioByBracket, ratioByBracket, activeAt } from "../../js/calc.js";
import { dosingSummary, matchesQuery } from "../../js/history.js";
import { mergeMeals } from "../../js/merge-meals.js";
import { treatmentsForEntry } from "../../js/nightscout.js";
import { validateEntry } from "../../js/core/schema.js";
import { outcomeByBracket, postMealCurves } from "../../js/insights.js";

const HOUR = 3600000;
const T0 = new Date(2026, 11, 1, 8, 0).getTime();
const item = (carbs, name = "Pizza") => ({ refType: "food", refId: "f-" + name, name, grams: carbs * 3, carbs, kcal: carbs * 4, carbsPer100g: 33.3, kcalPer100g: 133, gi: 60 });
const computed = { mealDose: 4, correctionDose: 0, finalDose: 4 };
const ratio = { name: "Morning", ratio: 10 };
const build = (o = {}) => buildMealEntry({ now: new Date(T0), mealType: "lunch", periodEntry: ratio, ratioEntry: ratio, items: [item(40)], eatingOut: false, noInsulin: false, computed, glucoseVal: null, ...o });
const meal = (ts, carbs, o = {}) => ({ id: "m" + ts, ts, mealType: "lunch", items: [item(carbs)], totalCarbs: carbs, totalKcal: carbs * 4, carbsUnknown: false, mealDose: carbs / 10, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "Morning", ratioValue: 10, ...o });

test("the filter choices and default", () => {
  assert.deepEqual(GUESS_FILTERS, ["counted", "all"]);
  assert.equal(DEFAULT_GUESS_FILTER, "counted");
});

test("a ticked meal is saved with carbsEstimated; an unticked one has no such field", () => {
  assert.equal(build({ carbsEstimated: true }).carbsEstimated, true);
  assert.equal("carbsEstimated" in build(), false);
  assert.equal("carbsEstimated" in build({ carbsEstimated: false }), false);
});

test("the flag never changes the dose or any other saved figure", () => {
  const a = build(), b = build({ carbsEstimated: true });
  delete b.carbsEstimated;
  assert.deepEqual(a, b);
});

test("Eating Out, or no carbs, never keeps the flag", () => {
  assert.equal("carbsEstimated" in build({ carbsEstimated: true, eatingOut: true }), false);
  assert.equal("carbsEstimated" in build({ carbsEstimated: true, items: [] }), false);
  assert.equal(keepGuessFlag({ ticked: true, totalCarbs: 0 }), false);
  assert.equal(keepGuessFlag({ ticked: true, totalCarbs: 12 }), true);
  assert.equal(keepGuessFlag({ ticked: false, totalCarbs: 12 }), false);
});

test("a treated low can be a guess too", () => {
  const e = build({ carbsEstimated: true, noInsulin: true, computed: { mealDose: 0, correctionDose: 0, finalDose: 0 } });
  assert.equal(isCarbGuess(e), true);
});

test("isCarbGuess: only meals with counted carbs", () => {
  assert.equal(isCarbGuess(meal(T0, 40, { carbsEstimated: true })), true);
  assert.equal(isCarbGuess(meal(T0, 40)), false);
  assert.equal(isCarbGuess(meal(T0, 0, { carbsEstimated: true, carbsUnknown: true })), false);
  assert.equal(isCarbGuess({ entryType: "basal", mealType: "basal", ts: T0, carbsEstimated: true, totalCarbs: 5 }), false);
  assert.equal(isCarbGuess({ entryType: "activity", ts: T0, carbsEstimated: true, totalCarbs: 5 }), false);
  assert.equal(isCarbGuess(null), false);
});

test("the Nightscout payload is identical with or without the flag", () => {
  const a = meal(T0, 40), b = meal(T0, 40, { carbsEstimated: true });
  assert.deepEqual(treatmentsForEntry(b), treatmentsForEntry(a));
});

test("active insulin and carbs are identical with or without the flag", () => {
  const settings = { insulinModel: { peakMinutes: 75, diaMinutes: 360 }, carbAbsorptionMinutes: { high: 120, medium: 180, low: 240, unknown: 180 } };
  const a = activeAt([meal(T0, 40)], settings, T0 + HOUR), b = activeAt([meal(T0, 40, { carbsEstimated: true })], settings, T0 + HOUR);
  assert.deepEqual(b, a);
});

test("totals keep guessed carbs, and the day says how much was guessed", () => {
  const now = new Date(2026, 11, 2, 12, 0).getTime();
  const h = [meal(T0, 40), meal(T0 + 4 * HOUR, 60, { carbsEstimated: true })];
  const { buckets } = buildTrendBuckets(h, 3, now);
  const day = buckets.find(b => b.entries > 0);
  assert.equal(day.carbs, 100);
  assert.equal(day.guessCarbs, 60);
  const s = dosingSummary(h, T0 - HOUR);
  assert.equal(s.totalCarbs, 100);
  assert.equal(s.guessedCount, 1);
});

test("guessSummary counts meals and grams on each side", () => {
  const s = guessSummary([meal(T0, 40), meal(T0 + HOUR, 60, { carbsEstimated: true }), meal(T0 + 2 * HOUR, 0, { carbsUnknown: true, carbsEstimated: true }), { entryType: "basal", ts: T0 }]);
  assert.deepEqual(s, { meals: 2, guessed: 1, counted: 1, carbs: 100, guessedCarbs: 60, pct: 60 });
  assert.equal(guessSummary([]).pct, 0);
});

test("the ideal ratio leaves guessed meals out with 'counted', keeps them with 'all'", () => {
  const settings = { timeRatios: [{ name: "Morning", ratio: 10, start: "06:00", end: "11:00" }], activityRatios: [] };
  // A counted meal followed by nothing (ideal = 10), and a guessed one followed by a 30 g low (ideal would be 10 x 70/40)
  const h = [meal(T0, 40), meal(T0 + 24 * HOUR, 40, { carbsEstimated: true }), { id: "low", ts: T0 + 25 * HOUR, mealType: "snack", items: [item(30)], totalCarbs: 30, noInsulin: true, mealDose: 0, correctionDose: 0 }];
  const counted = idealRatioByBracket(h, settings, 3, { skip: guessSkip("counted") }).rows[0];
  assert.equal(counted.count, 1); assert.equal(counted.ideal, 10); assert.equal(counted.skipped, 1);
  const all = idealRatioByBracket(h, settings, 3, { skip: guessSkip("all") }).rows[0];
  assert.equal(all.count, 2); assert.ok(all.ideal > 10);
  // The low after the guessed meal is still its own: never moved onto the counted meal the day before.
  const res = idealRatioByBracket(h, settings, 3, { skip: guessSkip("counted") });
  assert.equal(res.lowsUnattached, 0);
  // The ratio actually used is a fact, not a guess: still counted.
  assert.equal(ratioByBracket(h, settings).rows[0].count, 2);
});

test("anySkip joins the guess and activity choices", () => {
  const near = e => e.id === "near";
  const s = anySkip(guessSkip("counted"), near);
  assert.equal(s(meal(T0, 40, { carbsEstimated: true })), true);
  assert.equal(s({ ...meal(T0, 40), id: "near" }), true);
  assert.equal(s(meal(T0, 40)), false);
});

test("glucose insights use the skip for guessed meals", () => {
  const readings = [];
  for (let t = T0 - HOUR; t <= T0 + 30 * HOUR; t += 5 * 60000) readings.push({ at: t, mgdl: 120 });
  const h = [meal(T0, 40), meal(T0 + 24 * HOUR, 40, { carbsEstimated: true })];
  assert.equal(outcomeByBracket(h, readings, { skip: guessSkip("all") }).total, 2);
  assert.equal(outcomeByBracket(h, readings, { skip: guessSkip("counted") }).total, 1);
  const curves = postMealCurves(h, readings, { minMeals: 1, skip: guessSkip("counted") });
  assert.equal(curves.groups.find(g => g.label === "All meals").count, 1);
});

test("merging: one guessed part makes the merged meal a guess", () => {
  const a = meal(T0, 40, { id: "a" }), b = meal(T0 + 10 * 60000, 20, { id: "b", carbsEstimated: true });
  assert.equal(mergeMeals([a, b], "x").carbsEstimated, true);
  assert.equal("carbsEstimated" in mergeMeals([a, { ...b, carbsEstimated: undefined }], "x"), false);
});

test("search finds guessed meals", () => {
  assert.equal(matchesQuery(meal(T0, 40, { carbsEstimated: true }), "guess"), true);
  assert.equal(matchesQuery(meal(T0, 40), "guess"), false);
});

test("the schema accepts the flag and warns on a non-boolean", () => {
  assert.equal(validateEntry(meal(T0, 40, { carbsEstimated: true }), "e").length, 0);
  assert.ok(validateEntry(meal(T0, 40, { carbsEstimated: "yes" }), "e").some(p => p.path === "e.carbsEstimated"));
});
