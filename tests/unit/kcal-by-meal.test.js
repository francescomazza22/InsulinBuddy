// Calories by meal (2.120.0): breakfast, lunch, dinner, and snacks split into morning / afternoon / evening.
import test from "node:test";
import assert from "node:assert/strict";
import { calorieSummary, extrasForDay, kcalByMeal, usualByMeal, mealSlotOf, MEAL_SLOTS, dayKeyOf } from "../../js/calories.js";

process.env.TZ = process.env.TZ || "Europe/London";
const at = (d, h, m = 0) => new Date(2026, 11, 7 + d, h, m).getTime();   // d = 0: Monday 7 Dec 2026
const NOW = at(0, 21);
let n = 0;
const meal = (ts, mealType, kcal, over = {}) => ({ id: `m${++n}`, ts, mealType, items: [{ name: `Food ${n}`, grams: 100, carbs: 10, kcal }], totalCarbs: 10, totalKcal: kcal, mealDose: 1, correctionDose: 0, ...over });
const extras = [
  { id: "mozz", name: "Mozzarella", unit: "Porzione", kcalPerUnit: 286, perDay: 1, meals: ["lunch"] },
  { id: "oil", name: "Olive oil", unit: "tbsp", kcalPerUnit: 100, perDay: 2, meals: ["lunch", "dinner"] },
  { id: "fw", name: "Flat white", unit: "cup", kcalPerUnit: 110, perDay: 1, meals: [] },
  { id: "nuts", name: "Nuts", unit: "handful", kcalPerUnit: 90, perDay: 1, meals: ["snack"] }
];
const settings = { calories: { sex: "male", birthYear: 1985, heightCm: 180, weightKg: 75, lifeFactor: 1.4, eatingOutKcal: null, eatingOutMultiplier: null, extras } };
const today = s => { const sum = calorieSummary(s, settings, { days: 1, now: NOW }); const d = sum.days[0]; return kcalByMeal(d, extrasForDay(sum.rule, dayKeyOf(d.key), d.mealTypes, d.mealFoods)); };

test("snacks go by the time they were logged; treated lows count as snacks", () => {
  assert.equal(mealSlotOf({ mealType: "breakfast", ts: at(0, 15) }), "breakfast");
  assert.equal(mealSlotOf({ mealType: "snack", ts: at(0, 10, 30) }), "snack-morning");
  assert.equal(mealSlotOf({ mealType: "snack", ts: at(0, 12) }), "snack-afternoon");
  assert.equal(mealSlotOf({ mealType: "snack", ts: at(0, 17, 59) }), "snack-afternoon");
  assert.equal(mealSlotOf({ mealType: "snack", ts: at(0, 18) }), "snack-evening");
  assert.equal(mealSlotOf({ mealType: undefined, ts: at(0, 23) }), "snack-evening");
  assert.deepEqual(MEAL_SLOTS, ["breakfast", "snack-morning", "lunch", "snack-afternoon", "dinner", "snack-evening"]);
});

test("a day split by meal: food plus each meal's share of its extras; the rest apart; same total as the headline", () => {
  const h = [meal(at(0, 8), "breakfast", 400), meal(at(0, 10, 30), "snack", 150), meal(at(0, 13), "lunch", 600), meal(at(0, 16), "snack", 200), meal(at(0, 19, 30), "dinner", 700), meal(at(0, 20, 30), "snack", 250, { noInsulin: true })];
  const b = today(h);
  assert.equal(b.slots.breakfast.kcal, 400);
  assert.equal(b.slots["snack-morning"].food, 150);
  assert.equal(b.slots["snack-morning"].extras, 90, "the nuts go with the first snack");
  assert.equal(b.slots.lunch.kcal, 600 + 286 + 100, "mozzarella + its half of the oil");
  assert.equal(b.slots["snack-afternoon"].kcal, 200);
  assert.equal(b.slots.dinner.kcal, 800);
  assert.equal(b.slots["snack-evening"].kcal, 250, "a treated low in the evening");
  assert.equal(b.aside.kcal, 110); assert.deepEqual(b.aside.items.map(x => x.name), ["Flat white"]);
  const sum = calorieSummary(h, settings, { days: 1, now: NOW }), d = sum.days[0];
  const dx = extrasForDay(sum.rule, dayKeyOf(d.key), d.mealTypes, d.mealFoods);
  assert.equal(Math.round(b.total), Math.round(d.food + dx.total), "matches the headline");
});

test("extras waiting for their meal aren't counted yet; eating out with no estimate is flagged", () => {
  const b = today([meal(at(0, 8), "breakfast", 300), { id: "eo", ts: at(0, 13), mealType: "lunch", carbsUnknown: true, items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0 }]);
  assert.equal(b.slots.dinner.kcal, 0);
  assert.equal(b.slots.lunch.unknown, 1);
});

test("usual: each meal's average over logged days, today and unknown days left out", () => {
  const h = [];
  for (let d = -1; d >= -4; d--) { h.push(meal(at(d, 8), "breakfast", 400)); h.push(meal(at(d, 16), "snack", d === -1 ? 400 : 0)); h.push(meal(at(d, 13), "lunch", 500)); }
  h.push({ id: "eo", ts: at(-5, 13), mealType: "lunch", carbsUnknown: true, items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0 });
  h.push(meal(at(-5, 8), "breakfast", 9999));
  h.push(meal(at(0, 8), "breakfast", 5000));   // today: not in the usual
  const sum = calorieSummary(h, settings, { days: 29, now: NOW });
  const u = usualByMeal(sum.days, sum.rule);
  assert.equal(u.days, 4);
  assert.equal(u.breakfast, 400);
  assert.equal(u["snack-afternoon"], 100 + 90, "400 on one of 4 days, plus the nuts every day");
  assert.equal(u.lunch, 500 + 286 + 100);
  assert.equal(u.dinner, 0);
});
