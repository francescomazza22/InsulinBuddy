import test from "node:test";
import assert from "node:assert/strict";
import { sportAfterIndex, sportOverride, canBeSportMeal, gapText, SPORT_AFTER_HOURS } from "../../js/sport-after.js";
import { keepActivityRatioMeals } from "../../js/activity-stats.js";
import { idealRatioByBracket } from "../../js/calc.js";
import { weekdayWeekend } from "../../js/insights.js";
import { makeActivityEntry } from "../../js/activity.js";

process.env.TZ = process.env.TZ || "Europe/London";
const MIN = 60000;
const at = (day, h, m = 0) => new Date(2026, 9, 5 + day, h, m).getTime();   // day 0 = Monday 5 Oct 2026
let n = 0;
const SETTINGS = {
  timeRatios: [{ id: "tr-m", name: "Morning", ratio: 12, start: "05:30", end: "11:00" }, { id: "tr-e", name: "Evening", ratio: 15, start: "15:00", end: "23:30" }],
  activityRatios: [{ id: "ar-sport", name: "Sport", ratio: 18 }]
};
const meal = (ts, over = {}) => ({ id: `m${++n}`, ts, mealType: "breakfast", items: [{ name: "Porridge", grams: 60, carbs: 36 }], totalCarbs: 36, mealDose: 3, correctionDose: 0, noInsulin: false, ratioLabel: "Morning", ratioValue: 12, ...over });
const act = (ts, minutes = 45, intensity = "moderate", type = "run") => ({ ...makeActivityEntry({ type, minutes, intensity, ts, now: ts }), id: `a${++n}` });

test("a workout starting after the meal makes it a sport meal, counted with Sport", () => {
  const m = meal(at(0, 8)), run = act(at(0, 9, 10));
  const ix = sportAfterIndex([m, run], SETTINGS);
  assert.equal(ix.sportName, "Sport");
  assert.equal(ix.is(m), true);
  assert.equal(ix.retro(m), true);
  assert.equal(ix.bracketOf(m), "Sport");
  assert.equal(ix.workoutAfter(m).acts[0], run);
  assert.equal(gapText(m.ts, run.ts), "1 h 10 min after");
});

test("the window: from 15 min before the meal to 3 h after it, by the workout's start", () => {
  const m = meal(at(0, 8));
  const cases = [
    [at(0, 7, 30), false],                // started half an hour before eating (and ended before the meal: no)
    [at(0, 7, 50), true],                 // 10 min before: the meal was logged once on the way
    [at(0, 8, 0), true],
    [at(0, 10, 59), true],
    [at(0, 8 + SPORT_AFTER_HOURS, 1), false]   // over 3 h later
  ];
  for (const [ts, want] of cases) assert.equal(sportAfterIndex([m, act(ts)], SETTINGS).is(m), want, new Date(ts).toTimeString());
});

test("only real workouts count: light or short activity (a commute ride) doesn't", () => {
  const m = meal(at(0, 8));
  assert.equal(sportAfterIndex([m, act(at(0, 8, 20), 60, "light", "cycle")], SETTINGS).is(m), false, "light");
  assert.equal(sportAfterIndex([m, act(at(0, 8, 20), 18, "moderate", "cycle")], SETTINGS).is(m), false, "18 min commute");
  // Apple Health sends one session as pieces: 20 + 15 min, 3 min apart, join into one 35-minute workout
  const p1 = act(at(0, 9), 20, "hard"), p2 = act(at(0, 9, 23), 15, "moderate");
  const w = sportAfterIndex([m, p1, p2], SETTINGS);
  assert.equal(w.is(m), true);
  assert.deepEqual(w.workoutAfter(m).acts, [p1, p2]);
});

test("the override from Edit Meal wins both ways", () => {
  const m1 = meal(at(0, 8), { sportAfter: false }), m2 = meal(at(1, 8), { sportAfter: true });
  const ix = sportAfterIndex([m1, m2, act(at(0, 9))], SETTINGS);
  assert.equal(ix.auto(m1), true); assert.equal(ix.is(m1), false); assert.equal(ix.bracketOf(m1), "Morning");
  assert.equal(ix.auto(m2), false); assert.equal(ix.is(m2), true); assert.equal(ix.bracketOf(m2), "Sport");
  assert.equal(sportOverride(true, true), undefined, "agreeing with the app stores nothing");
  assert.equal(sportOverride(false, false), undefined);
  assert.equal(sportOverride(false, true), false);
  assert.equal(sportOverride(true, false), true);
});

test("what it never applies to", () => {
  const run = act(at(0, 9));
  const low = meal(at(0, 8, 30), { noInsulin: true, mealDose: 0, ratioLabel: "", ratioValue: null });
  const basal = { id: "b", ts: at(0, 8, 40), entryType: "basal", mealType: "basal", basalDose: 10, items: [], totalCarbs: 0 };
  const ix = sportAfterIndex([low, basal, run], SETTINGS);
  for (const e of [low, basal, run]) { assert.equal(ix.is(e), false); assert.equal(canBeSportMeal(e), false); }
  assert.equal(ix.is(meal(at(0, 8), { sportAfter: true, noInsulin: true })), false, "not even when marked by hand");
});

test("a meal already at the Sport ratio is a sport meal but not moved", () => {
  const m = meal(at(0, 8), { ratioLabel: "Sport", ratioValue: 18 });
  const ix = sportAfterIndex([m, act(at(0, 9))], SETTINGS);
  assert.equal(ix.is(m), true); assert.equal(ix.retro(m), false); assert.equal(ix.bracketOf(m), "Sport");
});

test("with no activity ratio in Settings nothing moves bracket", () => {
  const m = meal(at(0, 8));
  const ix = sportAfterIndex([m, act(at(0, 9))], { timeRatios: SETTINGS.timeRatios, activityRatios: [] });
  assert.equal(ix.is(m), true); assert.equal(ix.bracketOf(m), "Morning");
});

test("it reads the history only: nothing on any entry changes", () => {
  const h = [meal(at(0, 8)), act(at(0, 9)), meal(at(0, 19), { ratioLabel: "Evening", ratioValue: 15 })];
  const before = structuredClone(h);
  const ix = sportAfterIndex(h, SETTINGS);
  h.forEach(e => { ix.is(e); ix.bracketOf(e); ix.workoutAfter(e); });
  assert.deepEqual(h, before);
});

test("ideal ratio: the meal followed by sport moves from Morning to Sport; without bracketOf nothing changes", () => {
  const quiet = meal(at(0, 8)), sporty = meal(at(1, 8)), run = act(at(1, 9));
  const h = [quiet, sporty, run];
  const old = idealRatioByBracket(h, SETTINGS, 3);
  const row = (res, name) => res.rows.find(r => r.label === name);
  assert.equal(row(old, "Morning").count, 2); assert.equal(row(old, "Sport").count, 0);
  const ix = sportAfterIndex(h, SETTINGS);
  const res = idealRatioByBracket(h, SETTINGS, 3, { bracketOf: ix.bracketOf });
  assert.equal(row(res, "Morning").count, 1); assert.equal(row(res, "Sport").count, 1);
  assert.equal(row(res, "Sport").used, 12, "the ratio used is still the one logged");
  assert.equal(res.total, old.total);
  // the "Without activity" filter keeps it (it is a Sport meal now), as it keeps meals logged at Sport
  const withoutNear = e => e === sporty;   // stands in for "near a workout"
  const kept = idealRatioByBracket(h, SETTINGS, 3, { bracketOf: ix.bracketOf, skip: keepActivityRatioMeals(withoutNear, SETTINGS, ix.retro) });
  assert.equal(row(kept, "Sport").count, 1);
  const skippedOld = idealRatioByBracket(h, SETTINGS, 3, { skip: keepActivityRatioMeals(withoutNear, SETTINGS) });
  assert.equal(row(skippedOld, "Morning").skipped, 1, "without the new predicate the old behaviour is unchanged");
});

test("Activity ratios vs everyday counts meals followed by a workout with Sport", () => {
  const quiet = meal(at(0, 8)), sporty = meal(at(1, 8)), atSport = meal(at(2, 8), { ratioLabel: "Sport", ratioValue: 18, mealDose: 2 });
  const h = [quiet, sporty, atSport, act(at(1, 9))];
  const old = weekdayWeekend(h, [], SETTINGS);
  assert.equal(old.activity[0].n, 1); assert.equal(old.everyday.n, 2);
  const wk = weekdayWeekend(h, [], SETTINGS, { bracketOf: sportAfterIndex(h, SETTINGS).bracketOf });
  assert.equal(wk.activity[0].n, 2); assert.equal(wk.activity[0].found, 1); assert.equal(wk.everyday.n, 1);
});
