import test from "node:test";
import assert from "node:assert/strict";
import { idealRatioByBracket } from "../../js/calc.js";
import { nearActivity, activitySkip, keepActivityRatioMeals } from "../../js/activity-stats.js";

const H = 3600000, t0 = Date.UTC(2026, 10, 10, 12);
const settings = { timeRatios: [{ name: "Lunch", ratio: 8 }], activityRatios: [{ name: "Sport", ratio: 18 }] };
const meal = (ts, label, ratio) => ({ ts, mealType: "lunch", ratioLabel: label, ratioValue: ratio, totalCarbs: 50, mealDose: 3 });
const history = [
  { ts: t0 - H, entryType: "activity", mealType: "activity", intensity: "hard", durationMin: 45, totalCarbs: 0, mealDose: 0 },
  meal(t0, "Sport", 18), meal(t0 + 30 * H, "Lunch", 8)
];

test("without the fix, the default 'Without activity' filter empties the Sport row", () => {
  const skip = activitySkip("without", nearActivity(history));
  assert.equal(idealRatioByBracket(history, settings, 4, { skip }).rows.find(r => r.label === "Sport").count, 0);
});

test("Sport meals stay in; ordinary meals near activity are still left out", () => {
  const skip = keepActivityRatioMeals(activitySkip("without", nearActivity(history)), settings);
  const rows = idealRatioByBracket(history, settings, 4, { skip }).rows;
  assert.equal(rows.find(r => r.label === "Sport").count, 1);
  assert.equal(rows.find(r => r.label === "Lunch").count, 1);
  const near = [...history, meal(t0 + 10 * 60000, "Lunch", 8)];
  const rows2 = idealRatioByBracket(near, settings, 4, { skip: keepActivityRatioMeals(activitySkip("without", nearActivity(near)), settings) }).rows;
  assert.equal(rows2.find(r => r.label === "Lunch").count, 1, "a Lunch meal near the activity is still excluded");
});
