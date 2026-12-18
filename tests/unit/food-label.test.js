// Add from a label (2.143.0): the printed carbs must be exactly what reaches the meal, and slips are refused or pointed out.
import test from "node:test";
import assert from "node:assert/strict";
import { readLabel, labelPickItem, labelNutrients, labelLibraryFood, LABEL_DEFAULT_NAME } from "../../js/food-label.js";
import { mealNutrients, missingReport } from "../../js/nutrients.js";
import { buildMealEntry } from "../../js/core/meal-entry.js";
import { mergeMeals } from "../../js/merge-meals.js";
import { shopBoughtMatches } from "../../js/core/food-fields.js";
import { foodIcon } from "../../js/food-icons.js";
import { recentDistinctMeals } from "../../js/history.js";

const carbsOf = (f, n = 1) => Math.round(f.carbs * f.gramsPerUnit * n) / 100;   // as buildMealItem works it out

test("per pack without a weight: the carbs are exactly the printed ones", () => {
  for (const c of ["38.4", "38,4", "0", "7", "100", "137.5", "260"]) {
    const r = readLabel({ basis: "pack", carbs: c });
    assert.equal(r.ok, true, c);
    assert.ok(Math.abs(carbsOf(r.food) - Number(c.replace(",", "."))) <= 0.0151, `${c} -> ${carbsOf(r.food)}`);
    assert.ok(r.food.carbs <= 100);
    assert.equal(r.weightKnown, false);
  }
  assert.equal(readLabel({ basis: "pack", carbs: "1" }).food.name, LABEL_DEFAULT_NAME);
});

test("per pack and per serving with a weight keep the printed carbs to 0.1 g at any ordinary weight", () => {
  for (const basis of ["pack", "serving"]) for (const w of [30, 57, 187, 213, 450, 999]) for (const c of [3.7, 21.3, 29.9]) {
    const r = readLabel({ basis, carbs: String(c), weight: String(w) });
    assert.ok(Math.abs(carbsOf(r.food) - c) <= 0.06, `${c} g in ${w} g -> ${carbsOf(r.food)}`);
    assert.equal(r.food.unitLabel, basis);
  }
});

test("per 100 g needs the pack's weight", () => {
  assert.equal(readLabel({ basis: "100g", carbs: "20.5" }).empty, true);
  const r = readLabel({ basis: "100g", carbs: "20.5", weight: "180", kcal: "230" });
  assert.equal(carbsOf(r.food), 36.9);
  assert.equal(r.food.kcal, 230);
});

test("slips are refused", () => {
  const bad = o => { const r = readLabel(o); assert.equal(r.ok, false, JSON.stringify(o)); assert.ok(r.error); return r; };
  assert.equal(bad({ basis: "pack" }).empty, true);
  bad({ basis: "pack", carbs: "abc" });
  bad({ basis: "pack", carbs: "-5" });
  bad({ basis: "pack", carbs: "38", fat: "x" });
  bad({ basis: "pack", carbs: "200", weight: "180" });
  bad({ basis: "100g", carbs: "120", weight: "180" });
  bad({ basis: "pack", carbs: "38", weight: "0" });
  bad({ basis: "pack", carbs: "38", weight: "18000" });
});

test("doubtful calories warn but don't stop", () => {
  assert.equal(readLabel({ basis: "pack", carbs: "38.4", kcal: "421", protein: "22", fat: "19", weight: "187" }).warning, null);
  assert.match(readLabel({ basis: "pack", carbs: "38.4", kcal: "1765", protein: "22", fat: "19" }).warning, /kJ/);
  assert.match(readLabel({ basis: "pack", carbs: "38.4", kcal: "1765", weight: "187" }).warning, /kJ/);
  assert.match(readLabel({ basis: "pack", carbs: "80", kcal: "210" }).warning, /same column/);
  assert.equal(readLabel({ basis: "pack", carbs: "0", kcal: "0" }).warning, null);
});

function entry(id, over = {}) {
  const { food } = readLabel({ basis: "pack", name: "Sandwich", carbs: "40", kcal: "420", protein: "20", fat: "18", weight: "200", ...over });
  const p = labelPickItem(food), n = labelNutrients(food);
  const item = { refType: p.refType, refId: p.refId, name: p.name, grams: 200, quantity: 1, unitLabel: "pack", gramsPerUnit: 200, carbsPer100g: p.carbsPer100g, kcalPer100g: p.kcalPer100g, carbs: carbsOf(food), kcal: 420, ...(n ? { per100: n } : {}) };
  return { ...buildMealEntry({ now: new Date(1797600000000 + id * 60000), mealType: "lunch", items: [item], computed: { mealDose: 4, correctionDose: 0 } }), id: "h-" + id };
}

test("an unsaved label food brings its own protein, fat and salt to the day, and isn't a missing library food", () => {
  const e = entry(1);
  const m = mealNutrients(e, new Map());
  assert.equal(m.totals.protein, 20);
  assert.equal(m.totals.fat, 18);
  assert.deepEqual([m.missing.protein, m.missing.fat, m.missing.salt], [0, 0, 1]);   // no salt typed
  assert.equal(missingReport([e], [], [], [], { now: e.ts + 1000 }).gone.length, 0);
});

test("two different sandwiches stay apart when merged and in Recently logged", () => {
  const a = entry(1), b = entry(2, { carbs: "55" }), same = entry(3);
  assert.equal(mergeMeals([a, b], { id: "m" }).items.length, 2);
  const two = mergeMeals([a, same], { id: "m" });
  assert.equal(two.items.length, 1);
  assert.equal(two.totalCarbs, 80);
  assert.equal(recentDistinctMeals([a, entry(4, { name: "Wrap" })]).length, 2);
});

test("saved to the library: marked as from the label, and says when the weight isn't known", () => {
  const r = readLabel({ basis: "pack", name: "Sandwich", carbs: "38.4" });
  const f = labelLibraryFood(r.food, r.weightKnown);
  assert.equal(f.source, "label"); assert.equal(f.unitBased, true); assert.match(f.notes, /Weight not given/);
  assert.equal(f.category, "bought");
  assert.equal(labelLibraryFood(r.food, true).notes, "");
});

test("shop-bought foods can be listed by typing it (2.144.0); other foods aren't, and they get their own icon", () => {
  for (const q of ["shop", "Shop-bought", "shop bought", "bought"]) assert.equal(shopBoughtMatches("bought", q), true, q);
  for (const q of ["", "sho", "bread", "shopping"]) assert.equal(shopBoughtMatches("bought", q), false, q);
  assert.equal(shopBoughtMatches("other", "shop"), false);
  assert.equal(foodIcon("Xyz", "bought").icon, "bag");
  assert.equal(foodIcon("Chicken sandwich", "bought").icon !== "bag", true);
});
