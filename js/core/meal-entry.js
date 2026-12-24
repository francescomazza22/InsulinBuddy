// Builds the history record for a logged meal, and keeps food/recipe usage counts in step. No DOM, no app state.
import { round1, } from "../util.js";
import { compoundGiInfo } from "../calc.js";
import { keepGuessFlag } from "../carb-guess.js";

// input: { now:Date, mealType, periodEntry, ratioEntry, items, eatingOut, noInsulin, computed, glucoseVal, carbsEstimated }
// carbsEstimated (2.104.0): the carbs are a best guess. Kept only with counted food (never for Eating Out), see js/carb-guess.js.
export function buildMealEntry({ now, mealType, periodEntry, ratioEntry, items, eatingOut, noInsulin, computed, glucoseVal, carbsEstimated = false, profile = null, notLow = false }) {
  const kept = eatingOut ? [] : items;   // Eating Out saves no item list: its carbs were never counted
  return {
    id: "h-" + now.getTime(),
    ts: now.getTime(),
    mealType,
    periodName: periodEntry ? periodEntry.name.toLowerCase() : "",
    items: kept.map(i => ({
      refType: i.refType, refId: i.refId, name: i.name, grams: i.grams,
      quantity: i.quantity ?? null, unitLabel: i.unitLabel ?? null, gramsPerUnit: i.gramsPerUnit ?? null,
      gi: i.gi ?? null,
      carbsPer100g: i.carbsPer100g, kcalPer100g: i.kcalPer100g,
      carbs: i.carbs, kcal: i.kcal,
      ...(i.portion ? { portion: i.portion } : {}),   // "1/8" or "2 slices" when the amount was picked as a portion of a recipe
      ...(i.per100 ? { per100: { ...i.per100 } } : {})   // 2.143.0: protein / fat / salt per 100 g of a food added from its label
    })),
    totalCarbs: eatingOut ? 0 : round1(items.reduce((s, i) => s + i.carbs, 0)),
    totalKcal: eatingOut ? 0 : Math.round(items.reduce((s, i) => s + (i.kcal || 0), 0)),
    glycemicLoad: eatingOut ? null : compoundGiInfo(items),
    carbsUnknown: !!eatingOut,
    ...(keepGuessFlag({ ticked: carbsEstimated, eatingOut, totalCarbs: items.reduce((t, i) => t + (Number(i.carbs) || 0), 0) }) ? { carbsEstimated: true } : {}),
    mealDose: computed.mealDose,
    correctionDose: computed.correctionDose,
    // 2.67.0: units chosen on top of the calculated dose. Already INSIDE mealDose (or correctionDose when there was no meal
    // part), so every insulin total stays mealDose + correctionDose; this only says how much of it was extra.
    ...(computed.extraDose ? { extraDose: computed.extraDose } : {}),   // 2.68.0: negative = taken off by hand (inside correctionDose)
    ...(computed.capped ? { cappedFrom: computed.requested } : {}),   // what it calculated before the cap
    noInsulin: !!noInsulin,
    ...(noInsulin && notLow ? { notLow: true } : {}),   // 2.154.0: had with no insulin, but not to treat a low (js/low-kind.js)
    glucose: glucoseVal,
    ratioLabel: ratioEntry ? ratioEntry.name : "",
    ratioValue: ratioEntry ? ratioEntry.ratio : null,
    ...(profile ? { profile: String(profile) } : {})   // 2.115.0: the dosing profile in use (London, Bologna…), when profiles are on
  };
}

// delta +1 when a meal is logged, -1 when it is undone.
export function adjustUsage(library, recipes, refs, delta) {
  refs.forEach(u => {
    const f = u.refType === "food" ? library.find(x => x.id === u.refId) : recipes.find(x => x.id === u.refId);
    if (!f) return;
    if (delta < 0) { if (f.usageCount > 0) f.usageCount -= 1; }
    else f.usageCount = (f.usageCount || 0) + 1;
  });
}
