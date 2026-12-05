// Foods that replace a meal extra (2.111.0): "if lunch is pasta there's no mozzarella".
import test from "node:test";
import assert from "node:assert/strict";
import { calorieRule, cleanExtra, extrasForDay, mealExtrasKcal, todayCalories, calorieSummary, replacingFood, mealFoodsForDay, usualMealFoods, NOT_WITH_MAX } from "../../js/calories.js";
import { nutrientSummary } from "../../js/nutrients.js";

process.env.TZ = process.env.TZ || "Europe/London";
const at = (h, m = 0) => new Date(2026, 11, 7, h, m).getTime();   // Monday 7 Dec 2026
const NOW = at(21);
const DAY = "2026-12-07";
const mozz = { id: "mozz", name: "Mozzarella o Burrata", unit: "Porzione", kcalPerUnit: 286, perDay: 1, meals: ["lunch"], days: [1, 2, 3, 4, 5], notWith: ["pasta", "Tortelloni"] };
const oil = { id: "oil", name: "Olive oil", unit: "tbsp", kcalPerUnit: 119, perDay: 2, meals: ["lunch", "dinner"] };
const settings = (extras = [mozz, oil], more = {}) => ({ calories: { sex: "male", birthYear: 1985, heightCm: 180, weightKg: 75, lifeFactor: 1.4, extras, ...more } });
let n = 0;
const lunch = (foods, h = 13, over = {}) => ({ id: `l${++n}`, ts: at(h), mealType: "lunch", items: foods.map(name => ({ name, grams: 100, carbs: 50, kcal: 300 })), totalCarbs: 50 * foods.length, totalKcal: 300 * foods.length, mealDose: 5, correctionDose: 0, ...over });

test("matching: part of the name, case and accents ignored", () => {
  assert.equal(replacingFood(["Banana", "Pasta di semola"], ["pasta"]), "Pasta di semola");
  assert.equal(replacingFood(["Pasta al pomodoro"], ["PASTA"]), "Pasta al pomodoro");
  assert.equal(replacingFood(["Caffè"], ["caffe"]), "Caffè");
  assert.equal(replacingFood(["Pane comune", "Banana"], ["pasta"]), null);
  assert.equal(replacingFood(["Pasta"], []), null);
  assert.equal(replacingFood(["Pasta"], undefined), null);
});

test("cleaning: trimmed, no repeats, nothing under 2 letters, at most 12; absent when empty", () => {
  const x = cleanExtra({ name: "M", notWith: [" pasta ", "Pasta", "x", "", null, "riso"] });
  assert.deepEqual(x.notWith, ["pasta", "riso"]);
  assert.equal("notWith" in cleanExtra({ name: "M", notWith: [] }), false);
  assert.equal("notWith" in cleanExtra({ name: "M" }), false, "old extras are unchanged");
  assert.equal(cleanExtra({ name: "M", notWith: Array.from({ length: 20 }, (_, i) => `food ${i}`) }).notWith.length, NOT_WITH_MAX);
});

test("a pasta lunch leaves the mozzarella out; a bread lunch counts it", () => {
  const rule = calorieRule(settings().calories, NOW);
  const pasta = [lunch(["Pasta di semola", "Banana"])], bread = [lunch(["Pane comune", "Banana"])];
  const meals = new Set(["lunch"]);
  const a = extrasForDay(rule, DAY, meals, mealFoodsForDay(pasta, DAY, NOW)).items.find(i => i.id === "mozz");
  assert.equal(a.counted, 0); assert.equal(a.applies, false);
  assert.deepEqual(a.replaced, [{ meal: "lunch", food: "Pasta di semola" }]);
  const b = extrasForDay(rule, DAY, meals, mealFoodsForDay(bread, DAY, NOW)).items.find(i => i.id === "mozz");
  assert.equal(b.counted, 286); assert.deepEqual(b.replaced, []);
  // the oil has no "not with": unaffected either way
  assert.equal(extrasForDay(rule, DAY, meals, mealFoodsForDay(pasta, DAY, NOW)).items.find(i => i.id === "oil").counted, 119);
  // without the foods (old callers) nothing changes
  assert.equal(extrasForDay(rule, DAY, meals).items.find(i => i.id === "mozz").counted, 286);
});

test("pasta in any lunch entry that day counts (a snack logged as lunch too)", () => {
  const h = [lunch(["Haribo"], 15), lunch(["Tortelloni sainsbury", "Pear"], 13)];
  const s = calorieSummary(h, settings(), { days: 1, now: NOW });
  const plain = calorieSummary(h, settings([{ ...mozz, notWith: [] }, oil]), { days: 1, now: NOW });
  assert.equal(plain.days[0].extras - s.days[0].extras, 286, "the day's extras drop by one mozzarella");
  assert.equal(s.days[0].eaten, plain.days[0].eaten - 286);
});

test("a count set by hand for the day wins: he said he had it", () => {
  const h = [lunch(["Pasta di semola"])];
  const s = calorieSummary(h, settings([mozz], { dayExtras: { [DAY]: { mozz: 1 } } }), { days: 1, now: NOW });
  assert.equal(s.days[0].extras, 286);
});

test("the meal being built: pasta in the draft doesn't add the mozzarella", () => {
  const rule = calorieRule(settings([mozz]).calories, NOW);
  assert.equal(mealExtrasKcal(rule, DAY, "lunch", new Set(), ["Pasta di semola"]), 0);
  assert.equal(mealExtrasKcal(rule, DAY, "lunch", new Set(), ["Pane comune"]), 286);
  assert.equal(mealExtrasKcal(rule, DAY, "lunch", new Set()), 286, "no foods given: as before");
  const t1 = todayCalories([], settings([mozz]), at(12), 400, "lunch", ["Pasta di semola"]);
  const t2 = todayCalories([], settings([mozz]), at(12), 400, "lunch", ["Pane comune"]);
  assert.equal(t2.draft - t1.draft, 286);
});

test("nutrients follow: no mozzarella protein on a pasta day", () => {
  const withFig = { ...mozz, proteinPerUnit: 20 };
  const pasta = nutrientSummary([lunch(["Pasta di semola"])], settings([withFig]), [], [], { days: 1, now: NOW }).days[0];
  const bread = nutrientSummary([lunch(["Pane comune"])], settings([withFig]), [], [], { days: 1, now: NOW }).days[0];
  assert.equal(Math.round(bread.totals.protein - pasta.totals.protein), 20);
});

test("suggestions: the foods most often in those meals", () => {
  const h = [lunch(["Pasta di semola", "Banana"], 12), lunch(["Pasta di semola"], 13), lunch(["Pane comune"], 14), { ...lunch(["Toast"], 8), mealType: "breakfast" }];
  const u = usualMealFoods(h, ["lunch"], { now: NOW });
  assert.deepEqual(u.map(f => f.name), ["Pasta di semola", "Banana", "Pane comune"]);
  assert.equal(u[0].count, 2);
});
