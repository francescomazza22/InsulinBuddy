// Conformance cases for the features added after the first suite (2.48–2.108): pens, sensors, supplies, portions, food swaps,
// merging meals, ratio advice, the dose second opinion, basal plan, activities, Apple Health workouts, calories, nutrients
// and the "Next 2 hours" range. Same rules as tools/conformance-cases.mjs: inputs only, the results come from the real code.
//
// Every case here gives the same result in any time zone from UTC-10 to UTC+11 (checked by
// tests/unit/conformance-timezones.test.js). Anything that groups by local calendar day (calorie and nutrient summaries,
// meal types per day) is left out on purpose: a port needs its own time-zone tests for those (docs/CONFORMANCE.md).
import { penRule, pensRule, penDoseOf, inPen, newPen, setUnitsLeft, penStatus, leftText, penSummary, afterDose } from "../js/pens.js";
import { sensorRule, sensorStatus, sensorLeftText, sensorTypeName, sensorShortName, latestSensorChange, sensorGaps, sensorStartAdvice } from "../js/sensors.js";
import { suppliesRule, replay, placeAt, needlesPerDay, placeStock, supplyAlerts, packSuggestion, usageRates, coverDays, stashPlan, ownRates, kitDays } from "../js/supplies.js";
import { parsePortion, parseQuantity } from "../js/portion.js";
import { carbsForGrams, canAdjust, solveSwap, setGrams } from "../js/swap.js";
import { mergeBlockReason, mergeMeals } from "../js/merge-meals.js";
import { niceRatio, insulinChangePct, ratioAdvice, adviceReason } from "../js/ratio-advice.js";
import { sanityPool, doseSanity } from "../js/dose-sanity.js";
import { foodNameMatches } from "../js/food-search.js";
import { basalPlan, updatePlan, insulinName, planSlots, entryBasalKind, planEntryFields } from "../js/basal-insulin.js";
import { activityCheck, makeActivityEntry, applyActivityEdit, describeActivity, activityLabel, formatDuration as activityDuration, lastActivity, activityNsNote } from "../js/activity.js";
import { mapWorkoutLabel, caloriesDuring, estimateIntensity, workoutsToActivities } from "../js/health-import.js";
import { calorieRule, restingKcal, extrasKcal, missingDetails, activityKcal, eatingOutKcalFromInsulin, extraFromFood } from "../js/calories.js";
import { per100Index, mealNutrients, eatingOutNutrients, dailyGuide, compareToGuide } from "../js/nutrients.js";
import { forecastRange, forecastSummary } from "../js/glucose-forecast.js";

// ---------------------------------------------------------------- adapters (plain JSON in, plain JSON out)
const clone = v => structuredClone(v);
export const FEATURE_FUNCTIONS = {
  // pens: the status takes no callback here (the basal-insulin filter is covered by entryBasalKind)
  penRule, pensRule, penDoseOf, inPen, newPen, setUnitsLeft,
  penStatus: (rule, history, opts) => penStatus(rule, history, opts),
  penTexts: (rule, history, opts, dose) => { const s = penStatus(rule, history, opts); return { left: leftText(s), summary: penSummary(s), after: afterDose(s, dose) }; },
  // sensors
  sensorRule, sensorStatus, sensorTypeName, sensorShortName, latestSensorChange, sensorGaps, sensorStartAdvice,
  sensorLeftText: (rule, now) => sensorLeftText(sensorStatus(rule, now), now),
  // supplies: rule in, replay, stock, warnings, rates, cover, plan
  suppliesRule,
  suppliesReplay: (s, history, now) => replay(suppliesRule(s), history, now),
  placeAt: (s, ts) => placeAt(suppliesRule(s), ts),
  needlesPerDay,
  placeStock: (s, place, history, opts) => { const r = suppliesRule(s); return placeStock(r, place, replay(r, history, opts.now), opts); },
  supplyAlerts: (s, place, history, opts, alertOpts) => { const r = suppliesRule(s); return supplyAlerts(r, placeStock(r, place, replay(r, history, opts.now), opts), alertOpts); },
  packSuggestion, usageRates, coverDays, kitDays,
  ownRates: (s, rates, pens) => ownRates(suppliesRule(s), rates, pens),
  stashPlan: (s, history, rates, opts) => { const r = suppliesRule(s); return stashPlan(r, replay(r, history, opts.now), rates, opts); },
  // portions and swapping foods
  parsePortion, parseQuantity, carbsForGrams, canAdjust, solveSwap, setGrams: (item, grams) => setGrams(clone(item), grams),
  // merging meals
  mergeBlockReason, mergeMeals,
  // ratio advice and the dose second opinion
  niceRatio, insulinChangePct, ratioAdvice, adviceReason, sanityPool, doseSanity,
  doseSanityFromHistory: (history, now, dose) => doseSanity(sanityPool(history, now), dose),
  // food search
  foodNameMatches,
  // basal plan
  basalPlan, updatePlan, insulinName, planSlots, entryBasalKind, planEntryFields,
  // activities and Apple Health workouts
  activityCheck, makeActivityEntry, describeActivity, activityLabel, activityDuration, lastActivity, activityNsNote,
  applyActivityEdit: (entry, edit) => applyActivityEdit(clone(entry), edit),
  mapWorkoutLabel, caloriesDuring, estimateIntensity, workoutsToActivities,
  // calories and nutrients (single meals and settings only; day totals are local-day based)
  calorieRule, restingKcal: (c, at) => restingKcal(calorieRule(c, at), at), extrasKcal: c => extrasKcal(calorieRule(c)),
  missingDetails: c => missingDetails(calorieRule(c)), activityKcal, eatingOutKcalFromInsulin, extraFromFood,
  mealNutrients: (entry, library, recipes) => mealNutrients(entry, per100Index(library, recipes)),
  eatingOutNutrients, dailyGuide, compareToGuide,
  // Next 2 hours: the range from similar past moments (a small library and k, so the fixture stays readable)
  forecastRange: (library, now, k) => forecastRange(library, now, { k }),
  forecastSummary: (library, now, k) => forecastSummary(forecastRange(library, now, { k }))
};

// ---------------------------------------------------------------- inputs
const MIN = 60000, HOUR = 3600000, DAY = 86400000;
const T0 = Date.UTC(2026, 9, 1, 12, 0, 0);   // 1 Oct 2026 12:00 UTC, the same fixed "now" as the rest of the suite
const item = (o = {}) => ({ refType: "food", refId: "f1", name: "Rice", grams: 100, carbs: 28, kcal: 130, carbsPer100g: 28, kcalPer100g: 130, gi: 70, ...o });
const meal = (id, ts, o = {}) => ({ id, ts, mealType: "lunch", periodName: "day", items: [item()], totalCarbs: 28, totalKcal: 130, glycemicLoad: { value: 70, partial: false }, carbsUnknown: false, mealDose: 2.5, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "Day", ratioValue: 10, ...o });
const basal = (id, ts, units, slot, o = {}) => ({ id, ts, entryType: "basal", mealType: "basal", periodName: slot === "am" ? "morning" : "evening", basalDose: units, basalSlot: slot, items: [], totalCarbs: 0, totalKcal: 0, glycemicLoad: null, mealDose: 0, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "", ratioValue: null, ...o });
const act = (id, ts, o = {}) => ({ id, ts, entryType: "activity", mealType: "activity", activityType: "run", activityName: "", durationMin: 45, intensity: "moderate", note: "", items: [], totalCarbs: 0, totalKcal: 0, glycemicLoad: null, mealDose: 0, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "", ratioValue: null, ...o });

// Ten days of a plain routine: three meals (4, 6 and 5 u) and two basal doses (7 and 9 u) a day, ending just before T0.
const ROUTINE = [];
for (let d = 10; d >= 1; d--) {
  const day = T0 - d * DAY;
  ROUTINE.push(basal(`h-${day - 4 * HOUR}`, day - 4 * HOUR, 7, "am"));
  ROUTINE.push(meal(`h-${day - 3 * HOUR}`, day - 3 * HOUR, { mealType: "breakfast", totalCarbs: 40, mealDose: 4 }));
  ROUTINE.push(meal(`h-${day + 1 * HOUR}`, day + 1 * HOUR, { totalCarbs: 60, mealDose: 6 }));
  ROUTINE.push(meal(`h-${day + 7 * HOUR}`, day + 7 * HOUR, { mealType: "dinner", totalCarbs: 50, mealDose: 4.5, correctionDose: 0.5 }));
  ROUTINE.push(basal(`h-${day + 10 * HOUR}`, day + 10 * HOUR, 9, "pm"));
}
const WITH_EXTRAS = [...ROUTINE, act("h-act-1", T0 - 2 * DAY, {}), meal("h-low-1", T0 - 2 * DAY + HOUR, { mealType: "treated low", noInsulin: true, mealDose: 0, totalCarbs: 15 })];

export function addFeatureCases(add) {
  const F = (name, fn, ...args) => add("features", name, fn, ...args);
  const S = (name, fn, ...args) => add("supplies", name, fn, ...args);

  // ================= pens =================
  F("penRule: defaults for nothing", "penRule", null);
  F("penRule: odd values fall back", "penRule", { enabled: true, capacity: 99999, prime: 20, startedAt: -5, startUnits: 400, discardDays: 0, insulin: "Bad Name!" });
  F("penRule: a 1.5 mL U-300 basal pen, decimal comma", "penRule", { enabled: true, capacity: "450", prime: "2,5", startedAt: T0, startUnits: "120,25", discardDays: 56, insulin: "toujeo" });
  F("pensRule: both pens", "pensRule", { bolus: { enabled: true, capacity: 300 }, basal: null });
  for (const [n, e] of [["meal + correction", meal("a", T0, { mealDose: 4, correctionDose: 1.5 })], ["treated low", meal("b", T0, { noInsulin: true, mealDose: 0 })], ["negative correction floors at 0", meal("c", T0, { mealDose: 1, correctionDose: -2 })], ["basal", basal("d", T0, 8, "pm")], ["activity", act("e", T0)]])
    for (const kind of ["bolus", "basal"]) F(`penDoseOf: ${n} from the ${kind} pen`, "penDoseOf", e, kind);
  F("inPen: a dose after the start", "inPen", { id: `h-${T0 + 5 * MIN}`, ts: T0 + 5 * MIN }, T0);
  F("inPen: same minute, logged after New pen", "inPen", { id: `h-${T0 + 20000}`, ts: T0 }, T0 + 10000);
  F("inPen: same minute, logged before New pen", "inPen", { id: `h-${T0 + 5000}`, ts: T0 }, T0 + 10000);
  F("inPen: an hour before", "inPen", { id: `h-${T0 - HOUR}`, ts: T0 - HOUR }, T0);
  F("newPen", "newPen", { capacity: 300, prime: 2 }, T0);
  F("setUnitsLeft: 150 u in a 300 u pen", "setUnitsLeft", { capacity: 300 }, "150", T0);
  F("setUnitsLeft: more than the pen holds is refused", "setUnitsLeft", { capacity: 300 }, 301, T0);
  const bolusPen = { enabled: true, capacity: 300, startedAt: T0 - 5 * DAY - 2 * HOUR, startUnits: null };
  const basalPen = { enabled: true, capacity: 300, startedAt: T0 - 8 * DAY - 6 * HOUR, startUnits: 250, discardDays: 28 };
  F("penStatus: not tracking", "penStatus", { enabled: false }, ROUTINE, { kind: "bolus", now: T0 });
  F("penStatus: bolus pen started 5 days ago", "penStatus", bolusPen, ROUTINE, { kind: "bolus", now: T0 });
  F("penStatus: basal pen with a usual dose", "penStatus", basalPen, ROUTINE, { kind: "basal", now: T0, usual: 9 });
  F("penStatus: pen nearly empty (short)", "penStatus", { ...bolusPen, startUnits: 80 }, ROUTINE, { kind: "bolus", now: T0 });
  F("penStatus: more logged than the pen held (empty)", "penStatus", { ...bolusPen, startUnits: 20 }, ROUTINE, { kind: "bolus", now: T0 });
  F("penStatus: past its discard days", "penStatus", { ...bolusPen, startedAt: T0 - 30 * DAY, discardDays: 28 }, ROUTINE, { kind: "bolus", now: T0 });
  F("penStatus: priming per injection is counted when set", "penStatus", { ...bolusPen, prime: 2 }, ROUTINE, { kind: "bolus", now: T0 });
  F("penStatus: fresh pen, no doses yet", "penStatus", { enabled: true, capacity: 300, startedAt: T0 }, [], { kind: "bolus", now: T0 });
  F("penTexts: plenty left", "penTexts", bolusPen, ROUTINE, { kind: "bolus", now: T0 }, 5);
  F("penTexts: a dose bigger than what is left", "penTexts", { ...bolusPen, startUnits: 80 }, ROUTINE, { kind: "bolus", now: T0 }, 12);
  F("penTexts: with priming", "penTexts", { ...bolusPen, prime: 2 }, ROUTINE, { kind: "bolus", now: T0 }, 4);
  F("penTexts: empty pen", "penTexts", { ...bolusPen, startUnits: 20 }, ROUTINE, { kind: "bolus", now: T0 }, 4);
  F("penTexts: past its limit", "penTexts", { ...basalPen, startedAt: T0 - 30 * DAY }, ROUTINE, { kind: "basal", now: T0 }, 9);

  // ================= sensors =================
  F("sensorRule: defaults", "sensorRule", null);
  F("sensorRule: a known type sets its own length", "sensorRule", { enabled: true, type: "g7", wearDays: 3, graceHours: 1, startedAt: T0 });
  F("sensorRule: Other keeps typed days, half days", "sensorRule", { enabled: true, type: "other", wearDays: "7,3", graceHours: 6, startedAt: T0 });
  F("sensorRule: unknown type falls back", "sensorRule", { type: "nope", wearDays: 50 });
  for (const id of ["libre3", "libre2", "g7", "g6", "simplera", "other", "nope"]) {
    F(`sensorTypeName: ${id}`, "sensorTypeName", id);
    F(`sensorShortName: ${id}`, "sensorShortName", id);
  }
  const libre = { enabled: true, type: "libre3", startedAt: T0 - 3 * DAY - 5 * HOUR };
  const g7 = { enabled: true, type: "g7", startedAt: T0 - 10 * DAY - 4 * HOUR };
  F("sensorStatus: not tracking", "sensorStatus", { enabled: false }, T0);
  F("sensorStatus: day 4 of 15", "sensorStatus", libre, T0);
  F("sensorStatus: last day (soon)", "sensorStatus", { ...libre, startedAt: T0 - 14 * DAY - 6 * HOUR }, T0);
  F("sensorStatus: G7 in its grace period", "sensorStatus", g7, T0);
  F("sensorStatus: ended", "sensorStatus", { ...libre, startedAt: T0 - 16 * DAY }, T0);
  F("sensorLeftText: days and hours", "sensorLeftText", libre, T0);
  F("sensorLeftText: hours", "sensorLeftText", { ...libre, startedAt: T0 - 14 * DAY - 19 * HOUR }, T0);
  F("sensorLeftText: minutes", "sensorLeftText", { ...libre, startedAt: T0 - 15 * DAY + 40 * MIN }, T0);
  F("sensorLeftText: grace", "sensorLeftText", g7, T0);
  F("sensorLeftText: ended", "sensorLeftText", { ...libre, startedAt: T0 - 16 * DAY }, T0);
  F("latestSensorChange: newest change, other types and far-off dates ignored", "latestSensorChange", [
    { eventType: "Sensor Change", mills: T0 - 10 * DAY }, { eventType: "Sensor Start", created_at: new Date(T0 - 2 * DAY).toISOString() },
    { eventType: "Note", mills: T0 - HOUR }, { eventType: "Sensor Change", mills: T0 + DAY }, { eventType: "Sensor Change", date: T0 - 90 * DAY }], T0);
  F("latestSensorChange: none", "latestSensorChange", [], T0);
  const steady = (from, to) => { const out = []; for (let t = from; t <= to; t += 5 * MIN) out.push({ at: t }); return out; };
  const gapReadings = [...steady(T0 - 2 * DAY - 3 * HOUR, T0 - 2 * DAY), ...steady(T0 - 2 * DAY + 65 * MIN, T0 - 2 * DAY + 4 * HOUR), ...steady(T0 - 2 * DAY + 4 * HOUR + 20 * MIN, T0 - 2 * DAY + 6 * HOUR)];
  F("sensorGaps: a 65-minute warm-up gap (a 20-minute gap is ignored)", "sensorGaps", gapReadings);
  F("sensorGaps: too few readings around the gap", "sensorGaps", [{ at: T0 - 3 * HOUR }, { at: T0 - HOUR }, { at: T0 }]);
  const gap = { startedAt: T0 - 2 * DAY, resumedAt: T0 - 2 * DAY + 65 * MIN, gapMin: 65 };
  F("sensorStartAdvice: Nightscout has a newer change", "sensorStartAdvice", libre, { nsChange: T0 - HOUR, now: T0 });
  F("sensorStartAdvice: a Nightscout change already turned down", "sensorStartAdvice", libre, { nsChange: T0 - HOUR, declined: [T0 - HOUR], now: T0 });
  F("sensorStartAdvice: a gap near the end of the old sensor is suggested", "sensorStartAdvice", { ...libre, startedAt: T0 - 14 * DAY }, { gaps: [gap], now: T0 });
  F("sensorStartAdvice: a gap mid-sensor is not", "sensorStartAdvice", libre, { gaps: [gap], now: T0 });
  F("sensorStartAdvice: switched off", "sensorStartAdvice", { enabled: false }, { nsChange: T0, now: T0 });

  // ================= portions and swapping =================
  for (const [t, o] of [["150", {}], ["1,5", {}], ["", {}], ["abc", {}], ["-3", {}], ["6000", {}], ["1/2", { dishWeight: 800 }], ["Whole", { dishWeight: 800 }], ["intera", { dishWeight: 800 }], ["1/3", {}], ["2 slices", { dishWeight: 800, slices: 8 }], ["1/1", { dishWeight: 640 }]])
    F(`parsePortion: "${t}" ${JSON.stringify(o)}`, "parsePortion", t, o);
  for (const t of ["2", "1,5", "1/2", "½", "3/2", "1 1/2", "1½", "0", "", "x", "101", "1/0"]) F(`parseQuantity: "${t}"`, "parseQuantity", t);
  const pasta = item({ refId: "f2", name: "Pasta", grams: 80, carbs: 57.6, kcal: 288, carbsPer100g: 72, kcalPer100g: 360 });
  const apple = item({ refId: "f3", name: "Apple", grams: 150, carbs: 18, kcal: 78, carbsPer100g: 12, kcalPer100g: 52 });
  const cheese = item({ refId: "f4", name: "Cheese", grams: 30, carbs: 0, kcal: 120, carbsPer100g: 0, kcalPer100g: 400 });
  F("carbsForGrams", "carbsForGrams", pasta, 95);
  F("canAdjust: pasta", "canAdjust", pasta);
  F("canAdjust: cheese (no carbs)", "canAdjust", cheese);
  F("solveSwap: pasta takes up the rest", "solveSwap", { target: 75.6, items: [pasta, apple, cheese], adjustIdx: 0 });
  F("solveSwap: the others already go over", "solveSwap", { target: 15, items: [pasta, apple], adjustIdx: 0 });
  F("solveSwap: cheese can't adjust", "solveSwap", { target: 75.6, items: [pasta, apple, cheese], adjustIdx: 2 });
  F("setGrams: a quantity food becomes grams", "setGrams", item({ quantity: 0.5, unitLabel: "pitta", portion: "1/2", kcalPer100g: 250 }), 40.4);

  // ================= merging meals =================
  const m1 = meal("h-1", T0 - 2 * HOUR, { items: [item(), apple], totalCarbs: 46, totalKcal: 208, mealDose: 4.5, glucose: 140 });
  const m2 = meal("h-2", T0 - HOUR, { items: [item({ grams: 50, carbs: 14, kcal: 65 })], totalCarbs: 14, totalKcal: 65, mealDose: 1.5, correctionDose: 0.5, extraDose: 1, carbsEstimated: true });
  const low1 = meal("h-3", T0 - 3 * HOUR, { mealType: "treated low", noInsulin: true, mealDose: 0 });
  const out1 = meal("h-4", T0, { carbsUnknown: true, items: [], totalCarbs: 0 });
  for (const [n, list] of [["one meal", [m1]], ["two meals", [m1, m2]], ["a basal dose", [m1, basal("b", T0, 8, "pm")]], ["eating out", [m1, out1]], ["a low with a meal", [m1, low1]], ["two lows", [low1, { ...low1, id: "h-5" }]], ["the same meal twice", [m1, m1]]])
    F(`mergeBlockReason: ${n}`, "mergeBlockReason", list);
  F("mergeMeals: two meals, amounts added, guess kept", "mergeMeals", [m2, m1], { id: "h-merged" });
  F("mergeMeals: a merged meal merged again keeps every original", "mergeMeals", [{ ...m1, id: "h-m", mergedFrom: [{ id: "h-a" }, { id: "h-b" }] }, m2], { id: "h-merged-2" });

  // ================= ratio advice and second opinion =================
  for (const v of [17.9, 12.26, 3.33, 0.04, 25.25]) F(`niceRatio: ${v}`, "niceRatio", v);
  F("insulinChangePct: 1u:12g to 1u:18g", "insulinChangePct", 12, 18);
  F("insulinChangePct: bad input", "insulinChangePct", 0, 10);
  for (const [n, row] of [["no meals", { count: 0 }], ["too few", { count: 1, ideal: 14, current: 10, kind: "time", affected: 1, withLows: 1 }], ["about right", { count: 8, ideal: 10.3, current: 10, kind: "time" }],
    ["less insulin, with a halfway step", { count: 12, ideal: 15, current: 10, kind: "time", affected: 6, withLows: 5, withCorrections: 1 }], ["more insulin", { count: 9, ideal: 8.6, current: 10, kind: "activity", affected: 6, withCorrections: 6 }],
    ["range no longer in Settings", { count: 9, ideal: 13, used: 10, kind: "time" }], ["a meal-type row can't be changed", { count: 9, ideal: 13, current: 10, kind: "meal" }]]) {
    F(`ratioAdvice: ${n}`, "ratioAdvice", row);
    F(`adviceReason: ${n}`, "adviceReason", row);
  }
  F("sanityPool: recent insulin meals only", "sanityPool", WITH_EXTRAS, T0);
  for (const [n, d] of [["usual", { carbs: 60, mealDose: 6, finalDose: 6 }], ["bigger than any", { carbs: 60, mealDose: 12, finalDose: 12 }], ["larger than usual", { carbs: 50, mealDose: 7, finalDose: 7 }], ["smaller than usual", { carbs: 60, mealDose: 2, finalDose: 2.5 }], ["under 1 u", { carbs: 5, mealDose: 0.5, finalDose: 0.5 }]])
    F(`doseSanity: ${n}`, "doseSanityFromHistory", ROUTINE, T0, d);
  F("doseSanity: too little history", "doseSanity", [{ carbs: 50, meal: 5, total: 5 }], { carbs: 50, mealDose: 20, finalDose: 20 });

  // ================= food search =================
  for (const [name, q] of [["Spaghetti al pomodoro", "spag"], ["Spaghetti al pomodoro", "pomodoro spag"], ["Crème fraîche", "creme"], ["Wholemeal bread", "brown bread"], ["Potatoes, boiled", "potato"], ["Rice", ""], ["Rice", "pasta"], ["Yoghurt, Greek", "yogurt"]])
    F(`foodNameMatches: "${q}" in "${name}"`, "foodNameMatches", name, q);

  // ================= basal plan =================
  F("basalPlan: defaults", "basalPlan", null);
  F("basalPlan: once a day, evening, Toujeo", "basalPlan", { insulin: "toujeo", perDay: 1, onceSlot: "pm" });
  F("basalPlan: unknown insulin and odd values", "basalPlan", { insulin: "nope", perDay: 7, onceSlot: "noon", customName: "<b>x</b>" });
  F("updatePlan: the first insulin chosen becomes the legacy one", "updatePlan", { insulin: null }, { insulin: "levemir" });
  F("updatePlan: a later change keeps the legacy one", "updatePlan", { insulin: "levemir", legacyInsulin: "levemir" }, { insulin: "toujeo", perDay: 1 });
  for (const [id, n] of [["levemir", ""], ["lantus", ""], ["other", "My basal"], ["other", ""], [null, ""]]) F(`insulinName: ${id} "${n}"`, "insulinName", id, n);
  F("planSlots: twice a day", "planSlots", { perDay: 2 });
  F("planSlots: once, morning", "planSlots", { perDay: 1, onceSlot: "am" });
  F("entryBasalKind: an untyped dose counts as the legacy insulin", "entryBasalKind", basal("b1", T0, 8, "pm"), { insulin: "toujeo", legacyInsulin: "levemir" });
  F("entryBasalKind: a typed dose", "entryBasalKind", basal("b2", T0, 8, "pm", { basalInsulin: "toujeo", basalPerDay: 1 }), { insulin: "toujeo" });
  F("planEntryFields: with an insulin", "planEntryFields", { insulin: "toujeo", perDay: 1, onceSlot: "pm" });
  F("planEntryFields: none chosen", "planEntryFields", { insulin: null });

  // ================= activities and Apple Health workouts =================
  for (const [n, a] of [["fine", { type: "run", minutes: 45, intensity: "hard", ts: T0 - HOUR }], ["no type", { type: "nope", minutes: 45, intensity: "hard", ts: T0 }], ["other without a name", { type: "other", minutes: 45, intensity: "hard", ts: T0 }],
    ["no minutes", { type: "walk", minutes: 0, intensity: "light", ts: T0 }], ["over a day", { type: "walk", minutes: 1500, intensity: "light", ts: T0 }], ["no intensity", { type: "walk", minutes: 30, intensity: "x", ts: T0 }],
    ["no start", { type: "walk", minutes: 30, intensity: "light", ts: null }], ["in the future", { type: "walk", minutes: 30, intensity: "light", ts: T0 + HOUR }]])
    F(`activityCheck: ${n}`, "activityCheck", a, T0);
  F("makeActivityEntry: a run", "makeActivityEntry", { type: "run", minutes: 44.6, intensity: "hard", ts: T0 - HOUR, note: "  park   loop ", now: T0 });
  F("makeActivityEntry: Other with a name", "makeActivityEntry", { type: "other", name: "Climbing", minutes: 90, intensity: "moderate", ts: T0 - 2 * HOUR, now: T0 });
  F("applyActivityEdit: keeps the id", "applyActivityEdit", act("h-a1", T0 - HOUR), { type: "cycle", minutes: 30, intensity: "light", ts: T0 - 2 * HOUR, note: "commute" });
  for (const m of [5, 45, 60, 90, 120, 135]) F(`activityDuration: ${m}`, "activityDuration", m);
  F("describeActivity: run", "describeActivity", act("a", T0, { intensity: "hard" }));
  F("activityLabel: Other with a name", "activityLabel", act("a", T0, { activityType: "other", activityName: "Climbing" }));
  F("activityNsNote: with a note", "activityNsNote", act("a", T0, { note: "hills" }));
  F("lastActivity: the most recent run", "lastActivity", [act("a", T0 - DAY, { durationMin: 30 }), act("b", T0 - HOUR, { durationMin: 50, intensity: "hard" }), act("c", T0, { activityType: "walk" })], "run");
  for (const l of ["cycling", "traditional_strength_training", "Elliptical", "HIIT", "swimming", "walking", "running", "yoga", "tennis", ""]) F(`mapWorkoutLabel: "${l}"`, "mapWorkoutLabel", l);
  const kcalSamples = [{ start_time: new Date(T0 - 60 * MIN).toISOString(), end_time: new Date(T0 - 30 * MIN).toISOString(), value: 150, unit: "kcal" }, { start_time: new Date(T0 - 30 * MIN).toISOString(), end_time: new Date(T0).toISOString(), value: 90, unit: "kcal" }];
  F("caloriesDuring: overlapping share of each sample", "caloriesDuring", T0 - 45 * MIN, T0 - 15 * MIN, kcalSamples);
  F("caloriesDuring: no samples", "caloriesDuring", T0 - 45 * MIN, T0 - 15 * MIN, []);
  for (const [m, k] of [[30, 90], [30, 250], [30, 400], [30, null]]) F(`estimateIntensity: ${m} min, ${k} kcal`, "estimateIntensity", m, k);
  const sessions = [
    { id: "wk-1", label: "cycling", start_time: new Date(T0 - 60 * MIN).toISOString(), end_time: new Date(T0).toISOString() },
    { id: "wk-2", label: "walking", start_time: new Date(T0 - 5 * HOUR).toISOString(), end_time: new Date(T0 - 5 * HOUR + 3 * MIN).toISOString() },
    { id: "bad id!", label: "running", start_time: new Date(T0 - 3 * HOUR).toISOString(), end_time: new Date(T0 - 2 * HOUR).toISOString() },
    { id: "wk-3", label: "running", start_time: new Date(T0 - 3 * HOUR).toISOString(), end_time: new Date(T0 - 2 * HOUR).toISOString() },
    { id: "wk-4", label: "yoga", start_time: new Date(T0 - 26 * HOUR).toISOString(), end_time: new Date(T0 - 25 * HOUR).toISOString() }
  ];
  F("workoutsToActivities: new workouts in, short/bad/known/deleted ones out", "workoutsToActivities", [{ sessions, calories: kcalSamples }], { history: [{ id: "hk-wk-4" }], deleted: {}, now: T0 });
  F("workoutsToActivities: a deleted import stays deleted", "workoutsToActivities", [{ sessions: sessions.slice(0, 1), calories: null }], { history: [], deleted: { "hk-wk-1": T0 - DAY }, now: T0 });

  // ================= calories and nutrients =================
  const cal = { sex: "male", birthYear: 1985, heightCm: 180, weightKg: 75, lifeFactor: 1.3, eatingOutKcal: 900, eatingOutMultiplier: 2, extras: [{ id: "olive-oil", name: "Olive oil", unit: "tbsp", kcalPerUnit: 119, perDay: 2 }, { id: "flat-white", name: "Flat white", unit: "cup", kcalPerUnit: 110, perDay: 1 }] };
  F("calorieRule: defaults", "calorieRule", null, T0);
  F("calorieRule: a full profile", "calorieRule", cal, T0);
  F("calorieRule: values out of range are not set", "calorieRule", { sex: "x", birthYear: 2020, heightCm: 50, weightKg: 400, lifeFactor: 3, extras: [{ name: "" }, { id: "x", name: "  Biscuits  ", unit: "each", kcalPerUnit: "45,5", perDay: 2 }] }, T0);
  F("restingKcal: Mifflin-St Jeor", "restingKcal", cal, T0);
  F("restingKcal: female", "restingKcal", { ...cal, sex: "female" }, T0);
  F("restingKcal: missing a detail", "restingKcal", { ...cal, heightCm: null }, T0);
  F("extrasKcal", "extrasKcal", cal);
  F("missingDetails: none", "missingDetails", cal);
  F("missingDetails: everything", "missingDetails", {});
  for (const [n, e, w] of [["run estimate", act("a", T0, { durationMin: 45, intensity: "hard" }), 75], ["walk, light", act("a", T0, { activityType: "walk", durationMin: 60, intensity: "light" }), 75],
    ["Watch calories win", act("a", T0, { source: "appleHealth", note: "From Apple Health · 412 kcal (intensity estimated)" }), 75], ["no weight", act("a", T0), null], ["not an activity", meal("m", T0), 75]])
    F(`activityKcal: ${n}`, "activityKcal", e, w);
  F("eatingOutKcalFromInsulin: 6 u at 1u:10g, x2", "eatingOutKcalFromInsulin", 6, 10, 2);
  F("eatingOutKcalFromInsulin: no ratio", "eatingOutKcalFromInsulin", 6, 0, 2);
  F("extraFromFood: by weight", "extraFromFood", { name: "Parmesan", kcalPer100g: 392, proteinPer100g: 35.8, fatPer100g: 28, saltPer100g: 1.6, carbsPer100g: 0 }, 15);
  F("extraFromFood: by unit", "extraFromFood", { name: "Biscuit", kcalPer100g: 480, unitBased: true, unitLabel: "biscuit", gramsPerUnit: 12.5 }, null);
  F("extraFromFood: no calorie figure", "extraFromFood", { name: "Mystery" }, 30);
  const lib = [{ id: "f1", name: "Rice", carbs: 28, protein: 2.7, fat: 0.3, salt: 0 }, { id: "f3", name: "Apple", carbs: 12 }, { id: "f5", name: "Tomato sauce", carbs: 7, protein: 1.5, fat: 4, salt: 0.9 }];
  const recs = [{ id: "r1", name: "Rice and sauce", finalWeight: 400, items: [{ foodId: "f1", grams: 300 }, { foodId: "f5", grams: 150 }, { foodId: "f9", grams: 20 }] }];
  F("mealNutrients: foods with and without figures, and a recipe", "mealNutrients", meal("m", T0, { items: [item(), apple, item({ refType: "recipe", refId: "r1", name: "Rice and sauce", grams: 200 })], totalCarbs: 80 }), lib, recs);
  F("eatingOutNutrients: from insulin", "eatingOutNutrients", { kcal: 480, from: "insulin", carbs: 60 }, 2);
  F("eatingOutNutrients: fixed figure", "eatingOutNutrients", { kcal: 900, from: "fixed" }, 2);
  F("dailyGuide: from weight", "dailyGuide", { weightKg: 75 }, 2600);
  F("dailyGuide: no weight, no need", "dailyGuide", {}, null);
  for (const [n, v, g] of [["protein", 60, 60], ["protein", 40, 60], ["fat", 95, 70], ["salt", 5, 6], ["salt", 8, 6]]) F(`compareToGuide: ${n} ${v} vs ${g}`, "compareToGuide", n, v, g);

  // ================= Next 2 hours =================
  // A small library of past moments: glucose, trend, insulin and carbs left, and what followed every 15 minutes. Made with a
  // fixed recipe so it is readable; k is 5 here (40 in the app) to keep the file small.
  const lib2 = [];
  for (let i = 0; i < 24; i++) {
    const g = 90 + (i * 37) % 140, trend = ((i * 7) % 11) - 5, ins = (i % 4) * 0.75, carbs = (i % 3) * 15, after = {};
    for (let h = 15; h <= 120; h += 15) after[h] = Math.round((trend * h / 15) * 0.6 - ins * h / 4 + carbs * h / 60 * 0.8 + ((i * h) % 9) - 4);
    lib2.push({ t: T0 - (30 - i) * DAY, g, trend, insulinLeft: ins, carbsLeft: carbs, after });
  }
  const nowM = { t: T0, g: 150, trend: 2, insulinLeft: 1.5, carbsLeft: 15 };
  F("forecastRange: a range from the 5 most similar moments", "forecastRange", lib2, nowM, 5);
  F("forecastRange: not enough moments", "forecastRange", lib2.slice(0, 3), nowM, 5);
  F("forecastRange: falling and low", "forecastRange", lib2, { t: T0, g: 85, trend: -4, insulinLeft: 2.25, carbsLeft: 0 }, 5);
  F("forecastSummary: caption pieces", "forecastSummary", lib2, nowM, 5);

  // ================= supplies (needles, spare pens, sensors, places, stash) =================
  const sup = {
    enabled: true, countNeedles: true,
    places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: "travel", name: "Travel kit" }],
    active: "london", usedFrom: [{ at: T0 - 20 * DAY, place: "london" }],
    boxes: [
      { id: "b-n1", place: "london", item: "needles", count: 100, expiry: "2028-01-31", addedAt: T0 - 20 * DAY },
      { id: "b-n2", place: "london", item: "needles", count: 100, expiry: "2027-03-31", addedAt: T0 - 15 * DAY },
      { id: "b-p1", place: "london", item: "bolusPen", count: 5, expiry: "2026-10-20", addedAt: T0 - 20 * DAY },
      { id: "b-p2", place: "london", item: "basalPen", insulin: "levemir", count: 5, expiry: "2027-06-30", addedAt: T0 - 20 * DAY },
      { id: "b-s1", place: "london", item: "sensors", insulin: "libre3", count: 2, expiry: "2027-02-28", addedAt: T0 - 20 * DAY },
      { id: "b-s2", place: "london", item: "sensors", insulin: "libre2", count: 1, expiry: "2026-09-25", addedAt: T0 - 20 * DAY },
      { id: "b-n3", place: "bologna", item: "needles", count: 100, expiry: "2027-12-31", addedAt: T0 - 20 * DAY }
    ],
    events: [
      { id: "e-mv", at: T0 - 12 * DAY, type: "move", from: "london", to: "bologna", item: "bolusPen", count: 2 },
      { id: "e-p1", at: T0 - 6 * DAY, type: "pen", place: "london", item: "bolusPen" },
      { id: "e-s1", at: T0 - 4 * DAY, type: "pen", place: "london", item: "sensors", insulin: "libre3" },
      { id: "e-fx", at: T0 - 3 * DAY, type: "fix", lot: "b-n2", count: 40 }
    ],
    stash: { months: 3, leadDays: 7 }
  };
  S("suppliesRule: defaults", "suppliesRule", null);
  S("suppliesRule: London and Bologna", "suppliesRule", sup);
  S("suppliesRule: bad boxes and events dropped, a place always left", "suppliesRule", { places: [{ id: "bad id!", name: "x" }], boxes: [{ id: "ok", place: "nowhere", item: "needles", count: 5, addedAt: 1 }, { id: "z", place: "home", item: "cake", count: 1, addedAt: 1 }], events: [{ id: "e", at: 5, type: "move", from: "home", to: "home", item: "needles", count: 1 }], stash: { months: 40, leadDays: -1 } });
  S("placeAt: before and after a switch", "placeAt", { ...sup, usedFrom: [{ at: T0 - 20 * DAY, place: "london" }, { at: T0 - 2 * DAY, place: "bologna" }] }, T0 - DAY);
  S("replay: every box, move, pen and fix, then the injections", "suppliesReplay", sup, ROUTINE, T0);
  S("replay: chosen boxes moved, what's left rejoins its box (2.142.0)", "suppliesReplay", { ...sup, events: [...sup.events,
    { id: "e-k1", at: T0 - 9 * DAY, type: "move", from: "london", to: "travel", item: sup.boxes[0].item, count: 2, lot: sup.boxes[0].id },
    { id: "e-k2", at: T0 - 8 * DAY, type: "fix", lot: `e-k1~${sup.boxes[0].id}`, count: 1 },
    { id: "e-k3", at: T0 - 7 * DAY, type: "move", from: "travel", to: "london", item: sup.boxes[0].item, count: 1, all: true }] }, ROUTINE, T0);
  S("replay: My borsino filled, then used by each injection (2.149.0)", "suppliesReplay", { ...sup, pouch: { on: true, size: 10 }, events: [...sup.events, { id: "e-c1", at: T0 - 6 * DAY, type: "count", count: 4 }, { id: "e-c2", at: T0 - 4 * DAY, type: "move", from: "london", to: "borsino", item: "needles", count: 6 }] }, ROUTINE, T0);
  S("replay: needles kept as whole boxes", "suppliesReplay", { ...sup, countNeedles: false }, ROUTINE, T0);
  S("needlesPerDay: five injections a day", "needlesPerDay", ROUTINE, T0);
  S("needlesPerDay: nothing logged", "needlesPerDay", [], T0);
  S("placeStock: London", "placeStock", sup, "london", ROUTINE, { perDay: 5, now: T0 });
  S("placeStock: Bologna", "placeStock", sup, "bologna", ROUTINE, { perDay: 5, now: T0 });
  S("supplyAlerts: London", "supplyAlerts", sup, "london", ROUTINE, { perDay: 5, now: T0 }, { pens: { bolusPen: { tracking: true, daysLeft: 10 }, basalPen: { tracking: true, daysLeft: 2 }, sensors: { tracking: true, daysLeft: 1.5, type: "libre3", typeName: "Libre 3s" } }, basalInsulin: "levemir" });
  S("supplyAlerts: Bologna with no spare pens", "supplyAlerts", { ...sup, boxes: [...sup.boxes, { id: "b-bp", place: "bologna", item: "basalPen", count: 1, addedAt: T0 - 20 * DAY }], events: [...sup.events, { id: "e-p2", at: T0 - DAY, type: "pen", place: "bologna", item: "basalPen" }] }, "bologna", ROUTINE, { perDay: 5, now: T0 }, { pens: { basalPen: { tracking: true, daysLeft: 1 } } });
  S("packSuggestion: 10 days", "packSuggestion", { days: 10, needlesPerDay: 5, pens: { bolusPen: { perDay: 15.5, capacity: 300 }, basalPen: { perDay: 16, capacity: 300 } }, sensorDays: 15 });
  S("packSuggestion: no rates yet", "packSuggestion", { days: 3, needlesPerDay: null });
  S("packSuggestion: refused", "packSuggestion", { days: 0 });
  const rates = { now: T0, window: 28, pens: { bolus: { capacity: 300, discardDays: 28 }, basal: { capacity: 300, discardDays: 42 } }, sensorDays: 15 };
  S("usageRates: ten days of routine", "usageRates", ROUTINE, rates);
  S("ownRates: own needles and bolus units, the estimate for the rest (2.146.0)", "ownRates", { ...sup, use: { needles: 6, bolusUnits: 20 } }, { needles: 5, bolusUnits: 15, basalUnits: 16, bolusPen: 0.05, basalPen: 0.06, sensors: 1 / 15 }, { bolus: { capacity: 300, discardDays: 28 }, basal: { capacity: 300, discardDays: 28 } });
  S("kitDays: what runs out first, pens expiring before their turn (2.146.0)", "kitDays", [{ id: "a", item: "needles", left: 140, expiry: null, insulin: null, addedAt: 1 }, { id: "b", item: "bolusPen", left: 2, expiry: "2026-12-31", insulin: null, addedAt: 1 }, { id: "c", item: "basalPen", left: 2, expiry: null, insulin: "levemir", addedAt: 1 }, { id: "d", item: "sensors", left: 1, expiry: null, insulin: "libre2", addedAt: 1 }], { needles: 5, bolusPen: 0.06, basalPen: 0.1, sensors: 1 / 15 }, { now: T0, basalInsulin: "levemir", sensorType: "libre3" });
  S("usageRates: too little log", "usageRates", ROUTINE.slice(-4), rates);
  S("coverDays: two boxes, one would expire first", "coverDays", [{ id: "a", left: 100, expiry: "2026-10-10", addedAt: 1 }, { id: "b", left: 100, expiry: null, addedAt: 2 }], 5, T0, 0);
  S("coverDays: starting after the pen in use", "coverDays", [{ id: "p", left: 3, expiry: "2027-06-30", addedAt: 1 }], 1 / 19.4, T0, 12);
  S("coverDays: no rate", "coverDays", [], 0, T0, 0);
  S("stashPlan: three months in London and Bologna", "stashPlan", sup, ROUTINE, { needles: 5, bolusPen: 15.5 / 300, basalPen: 16 / 300, sensors: 1 / 15 }, { now: T0, basalInsulin: "levemir", sensorType: "libre3", inUse: { bolusPen: 8, basalPen: 2, sensors: 11 } });
  S("stashPlan: a six-month stash with a 14-day wait", "stashPlan", { ...sup, stash: { months: 6, leadDays: 14 } }, ROUTINE, { needles: 5, bolusPen: 0.05, basalPen: null, sensors: 1 / 15 }, { now: T0, sensorType: "libre3" });
}
