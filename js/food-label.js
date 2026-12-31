// Add from a food label (2.143.0): the figures printed on a pack turned into one food for the meal, as it is. Pure: no DOM,
// no state, and no dose. It only gives a food and an amount; the carbs then go through the same buildMealItem, and the dose
// through computeDose, as for any other food.
//
// A label gives its figures per pack, per serving or per 100 g. All three become "one unit (pack or serving) of N grams with
// X g carbs per 100 g", which is how a food logged by quantity already works. When the weight isn't on the label (or wasn't
// typed), one unit stands for 100 g, so the carbs are exactly the printed ones; `weightKnown` is then false.

import { parseDecimalInput } from "./util.js";
import { SHOP_BOUGHT } from "./core/food-fields.js";

export const LABEL_BASES = [
  { id: "pack", label: "Per pack", unit: "pack" },
  { id: "serving", label: "Per serving", unit: "serving" },
  { id: "100g", label: "Per 100 g", unit: "pack" }
];
export const LABEL_DEFAULT_NAME = "Food from a label";
export const LABEL_MAX_WEIGHT = 5000;
const KCAL_MAX_PER_100G = 900;     // pure fat: nothing you can eat has more
const FIELDS = [["carbs", "Carbs"], ["kcal", "Calories"], ["protein", "Protein"], ["fat", "Fat"], ["salt", "Salt"], ["weight", "Weight"]];
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;

/**
 * input: { name, basis: "pack" | "serving" | "100g", carbs, kcal, protein, fat, salt, weight } with the figures as typed.
 * Gives { ok: true, food: { name, unitLabel, gramsPerUnit, carbs, kcal, protein, fat, salt (all per 100 g, null = not given) },
 * weightKnown, warning } or { ok: false, empty?, error }. A figure that can't be right is refused; a doubtful one only warns.
 */
export function readLabel(input) {
  const basis = LABEL_BASES.find(b => b.id === input.basis) || LABEL_BASES[0];
  const v = {};
  for (const [key, label] of FIELDS) {
    const text = String(input[key] ?? "").trim();
    v[key] = text === "" ? null : parseDecimalInput(text);
    if (Number.isNaN(v[key])) return { ok: false, error: `${label}: that isn't a number I can read. Try something like 38.4 or 38,4.` };
  }
  if (v.carbs == null) return { ok: false, empty: true, error: "Type the carbs from the label." };
  const per100 = basis.id === "100g";
  // By grams (2.161.0) the amount is weighed, not a share of the pack: per 100 g then needs no pack weight, but per pack does.
  if (input.byGrams && !per100 && v.weight == null) return { ok: false, empty: true, error: `Type the ${basis.unit}'s weight too, to go by grams.` };
  if (per100 && v.weight == null && !input.byGrams) return { ok: false, empty: true, error: "Type the pack's weight too, to work out its carbs." };
  if (v.weight != null && !(v.weight > 0)) return { ok: false, error: "The weight has to be more than 0 g." };
  if (v.weight > LABEL_MAX_WEIGHT) return { ok: false, error: `That's more than ${LABEL_MAX_WEIGHT / 1000} kg. Check the weight.` };
  if (per100 && v.carbs > 100) return { ok: false, error: "There can't be more than 100 g carbs in 100 g. Is that the figure per pack?" };
  if (!per100 && v.weight != null && v.carbs > v.weight) return { ok: false, error: `That's more carbs than the ${basis.unit} weighs. Check both figures.` };

  // Without a weight one unit stands for 100 g (or the next hundred up, so the carbs never pass 100 per 100 g).
  const grams = v.weight != null ? v.weight : 100 * Math.max(1, Math.ceil(v.carbs / 100));
  const to100 = x => (x == null ? null : per100 ? x : r2(x * 100 / grams));
  const food = { name: String(input.name ?? "").trim() || LABEL_DEFAULT_NAME, unitLabel: basis.unit, gramsPerUnit: grams,
    carbs: to100(v.carbs), kcal: to100(v.kcal), protein: to100(v.protein), fat: to100(v.fat), salt: to100(v.salt) };
  return { ok: true, food, weightKnown: v.weight != null, warning: labelWarning(v, v.weight != null || per100 ? food.kcal : null) };
}

// Calories against the other figures: catches kJ typed as kcal, and carbs read from the wrong column.
function labelWarning(v, kcalPer100) {
  if (v.kcal == null) return null;
  const carbKcal = v.carbs * 4;
  const kj = "Those calories look too high. Did you type the kJ figure instead of kcal?";
  if (kcalPer100 > KCAL_MAX_PER_100G) return kj;
  if (v.protein != null && v.fat != null && v.kcal > 2.5 * (carbKcal + v.protein * 4 + v.fat * 9) + 20) return kj;
  if (carbKcal > v.kcal * 1.25 + 10) return `${r1(v.carbs)} g carbs alone is about ${Math.round(carbKcal)} kcal, more than the ${Math.round(v.kcal)} kcal typed. Check both come from the same column.`;
  return null;
}

/** The food as buildMealItem takes it: logged by quantity, not tied to the library (refType "quick") unless `saved` is given. */
export function labelPickItem(food, saved = null, byGrams = false) {
  return { refType: saved ? "food" : "quick", refId: saved ? saved.id : null, name: food.name, category: SHOP_BOUGHT,
    carbsPer100g: food.carbs, kcalPer100g: food.kcal, gi: null, unitBased: !byGrams, unitLabel: byGrams ? null : food.unitLabel, gramsPerUnit: byGrams ? null : food.gramsPerUnit };
}

/** Protein, fat and salt per 100 g, kept on the logged item itself because there's no library food to look them up in. */
export function labelNutrients(food) {
  const out = {};
  for (const k of ["protein", "fat", "salt"]) if (food[k] != null) out[k] = food[k];
  return Object.keys(out).length ? out : null;
}

/** The library food for "Save to my library" (without id). By grams it's an ordinary food per 100 g; `barcode` finds it on the next scan. */
export function labelLibraryFood(food, weightKnown, { byGrams = false, barcode = null } = {}) {
  return { usageCount: 0, name: food.name, category: SHOP_BOUGHT, carbs: food.carbs, kcal: food.kcal, fat: food.fat, protein: food.protein, salt: food.salt,
    gi: null, notes: weightKnown || byGrams ? "" : `Weight not given: 1 ${food.unitLabel} is entered as ${food.gramsPerUnit} g, so only the figures per ${food.unitLabel} are right.`,
    favorite: false, unitBased: !byGrams, unitLabel: byGrams ? null : food.unitLabel, gramsPerUnit: byGrams ? null : food.gramsPerUnit, source: "label", icon: null,
    ...(barcode ? { barcode } : {}) };
}
