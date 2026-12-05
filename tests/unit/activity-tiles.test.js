// 2.113.1: the Without activity / Near activity / All meals chips must change the Trends tiles they sit above.
// Carbs per unit and the chip counts follow the chip; the chip counts count the same meals as "Meals logged"
// (no low treatments, no correction-only entries), so "All meals" equals "Meals logged".
import { test } from "node:test";
import assert from "node:assert/strict";
import { nearActivity, activitySkip, countNearActivity, tileMeals, carbsPerUnit } from "../../js/activity-stats.js";

process.env.TZ = process.env.TZ || "Europe/London";
const at = (day, h, m = 0) => new Date(2026, 9, 5 + day, h, m).getTime();
const meal = (ts, carbs, dose) => ({ ts, totalCarbs: carbs, mealDose: dose, correctionDose: 0, mealType: "lunch" });
const ride = ts => ({ entryType: "activity", ts, durationMin: 45, intensity: "moderate", kind: "cycling" });

const quiet = meal(at(1, 13), 60, 6);        // 10 g/u
const active = meal(at(0, 8), 60, 3);        // 20 g/u, eaten just before a ride
const low = { ts: at(0, 9), totalCarbs: 15, noInsulin: true, mealDose: 0 };
const corr = { ts: at(1, 18), totalCarbs: 0, mealDose: 0, correctionDose: 1, mealType: "correction" };
const history = [quiet, active, low, corr, ride(at(0, 8, 30))];
const near = nearActivity(history);

test("carbs per unit changes with the activity chip", () => {
  assert.equal(carbsPerUnit(history, activitySkip("all", near)), 13.3);
  assert.equal(carbsPerUnit(history, activitySkip("without", near)), 10);
  assert.equal(carbsPerUnit(history, activitySkip("only", near)), 20);
  assert.equal(carbsPerUnit([low, corr], () => false), null);
});

test("chip counts count the same meals as Meals logged", () => {
  const meals = tileMeals(history);
  assert.deepEqual(meals, [quiet, active]);
  const c = countNearActivity(meals, near);
  assert.deepEqual(c, { near: 1, other: 1 });
  assert.equal(c.near + c.other, meals.length);
});
