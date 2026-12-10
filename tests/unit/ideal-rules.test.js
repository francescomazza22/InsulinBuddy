// 2.130.0: the ideal ratio's assumptions (js/ideal-rules.js) and how idealRatioByBracket uses them.
// The bug (10 Dec 2026, his data): every carb eaten with no insulin was counted as a low treatment, including snacks at
// 6–9 mmol/L, which made the Morning ratio look far too strong.
import test from "node:test";
import assert from "node:assert/strict";
import { idealRatioByBracket } from "../../js/calc.js";
import { idealRule, isDefaultIdealRule, lowReadingCheck, countsAsLow, lowThresholdIn, lowThresholdFrom, IDEAL_RULE_DEFAULTS } from "../../js/ideal-rules.js";
import { ratioAdvice } from "../../js/ratio-advice.js";

const H = 3600000, MIN = 60000, T0 = Date.UTC(2026, 11, 3, 8, 0);
const settings = { timeRatios: [{ name: "Morning", ratio: 17.5, start: "05:30", end: "11:00" }], activityRatios: [] };
const meal = (ts, extra = {}) => ({ id: "m" + ts, ts, mealType: "breakfast", ratioLabel: "Morning", ratioValue: 17.5, totalCarbs: 70, mealDose: 4, correctionDose: 0, ...extra });
const snack = (ts, g) => ({ id: "s" + ts, ts, mealType: "snack", totalCarbs: g, mealDose: 0, noInsulin: true });
const corr = (ts, u) => ({ id: "c" + ts, ts, mealType: "correction", totalCarbs: 0, mealDose: 0, correctionDose: u });
const flat = (from, to, mgdl) => { const out = []; for (let t = from; t <= to; t += 5 * MIN) out.push({ at: t, mgdl }); return out; };

test("BUG: a snack at 6.3 mmol/L after breakfast was counted as a low treatment (legacy behaviour kept when no rule is given)", () => {
  const entries = [meal(T0), snack(T0 + 69 * MIN, 34.5)];
  const legacy = idealRatioByBracket(entries, settings, 3);
  assert.equal(legacy.lowsCounted, 1, "before 2.130.0 it counted as a low");
  assert.ok(legacy.rows[0].ideal > 17.5 * 1.4, "and pushed the ideal ratio up by about half");
});

test("FIX: with the default rule and readings, a snack at a normal reading is left out; a real low still counts", () => {
  const readings = [...flat(T0 - H, T0 + 3 * H, 113)];   // 6.3 mmol/L all morning
  const rule = idealRule({});
  const entries = [meal(T0), snack(T0 + 69 * MIN, 34.5)];
  const r = idealRatioByBracket(entries, settings, 3, { rule, lowCheck: lowReadingCheck(rule, readings) });
  assert.equal(r.lowsCounted, 0);
  assert.equal(r.notLowSkipped, 1);
  assert.equal(r.rows[0].ideal, 17.5, "nothing followed the meal, so ideal equals the ratio used");

  const lowReadings = readings.map(x => (x.at >= T0 + 55 * MIN && x.at <= T0 + 69 * MIN ? { ...x, mgdl: 63 } : x));   // 3.5 mmol/L
  const r2 = idealRatioByBracket(entries, settings, 3, { rule, lowCheck: lowReadingCheck(rule, lowReadings) });
  assert.equal(r2.lowsCounted, 1);
  assert.ok(r2.rows[0].ideal > 17.5);
});

test("no reading near the carbs: counted or left out as chosen; no readings at all behaves the same", () => {
  const entries = [meal(T0), snack(T0 + 60 * MIN, 20)];
  const readings = flat(T0 + 2 * H, T0 + 4 * H, 70);   // nothing in the 20 min before the snack
  for (const noReading of ["count", "skip"]) {
    const rule = idealRule({ noReading });
    const a = idealRatioByBracket(entries, settings, 3, { rule, lowCheck: lowReadingCheck(rule, readings) });
    const b = idealRatioByBracket(entries, settings, 3, { rule, lowCheck: null });
    for (const r of [a, b]) {
      assert.equal(r.lowsCounted, noReading === "count" ? 1 : 0, noReading);
      assert.equal(noReading === "count" ? r.noReadingCounted : r.noReadingSkipped, 1);
    }
  }
});

test("lowCheck 'all' gives exactly the old results", () => {
  const entries = [meal(T0), snack(T0 + 69 * MIN, 34.5), corr(T0 + 2 * H, 1), meal(T0 + 24 * H), snack(T0 + 25 * H, 15)];
  const old = idealRatioByBracket(entries, settings, 3);
  const now = idealRatioByBracket(entries, settings, 3, { rule: idealRule({ lowCheck: "all" }), lowCheck: lowReadingCheck({}, flat(T0, T0 + 30 * H, 150)) });
  assert.deepEqual(now.rows, old.rows);
  assert.equal(now.lowsCounted, old.lowsCounted);
});

test("corrections, the next meal's correction and hand-added insulin can each be left out", () => {
  const base = [meal(T0, { extraDose: 1 }), corr(T0 + 1 * H, 1), meal(T0 + 2 * H, { correctionDose: 1 })];
  const all = idealRatioByBracket(base, settings, 3, { rule: idealRule({ lowCheck: "all" }) });
  assert.equal(all.correctionsCounted, 2);
  assert.equal(all.rows[0].withExtra, 1);
  const noCorr = idealRatioByBracket(base, settings, 3, { rule: idealRule({ lowCheck: "all", countCorrections: false }) });
  assert.equal(noCorr.correctionsCounted, 1); assert.equal(noCorr.correctionsOff, 1);
  const noNext = idealRatioByBracket(base, settings, 3, { rule: idealRule({ lowCheck: "all", countNextMealCorrection: false }) });
  assert.equal(noNext.correctionsCounted, 1); assert.equal(noNext.correctionsOff, 1);
  const noExtra = idealRatioByBracket(base, settings, 3, { rule: idealRule({ lowCheck: "all", countExtras: false }) });
  assert.equal(noExtra.rows[0].withExtra, 0);
  const none = idealRatioByBracket(base, settings, 3, { rule: idealRule({ lowCheck: "all", countCorrections: false, countNextMealCorrection: false, countExtras: false }) });
  assert.equal(none.rows[0].ideal, 17.5);
});

test("the rule cleans every value and falls back to the defaults", () => {
  assert.deepEqual(idealRule(null), { ...IDEAL_RULE_DEFAULTS });
  assert.ok(isDefaultIdealRule(undefined));
  const r = idealRule({ lowCheck: "x", lowBelowMgdl: 500, lookBeforeMin: 1, noReading: 3, countCorrections: "no", minMeals: 0, closePct: "", stepPct: 99 });
  assert.equal(r.lowCheck, "glucose"); assert.equal(r.lowBelowMgdl, 126); assert.equal(r.lookBeforeMin, 5); assert.equal(r.noReading, "count");
  assert.equal(r.countCorrections, true); assert.equal(r.minMeals, 1); assert.equal(r.closePct, 5); assert.equal(r.stepPct, 50);
  assert.equal(isDefaultIdealRule({ minMeals: 4 }), false);
});

test("threshold in mmol/L and back; reading window edges", () => {
  assert.equal(lowThresholdIn({}, "mmol"), 4.5);
  assert.equal(lowThresholdIn({}, "mgdl"), 81);
  assert.equal(lowThresholdFrom("4.5", "mmol"), 81);
  assert.equal(lowThresholdFrom(70, "mgdl"), 70);
  assert.equal(lowThresholdFrom("x", "mmol"), null);
  const check = lowReadingCheck({ lookBeforeMin: 20 }, [{ at: T0 - 21 * MIN, mgdl: 60 }, { at: T0 + 6 * MIN, mgdl: 60 }]);
  assert.equal(check({ ts: T0 }), "noReading", "21 min before and 6 min after are outside");
  const check2 = lowReadingCheck({ lookBeforeMin: 20 }, [{ at: T0 - 20 * MIN, mgdl: 81 }]);
  assert.equal(check2({ ts: T0 }), "low", "at the threshold counts");
  assert.deepEqual(countsAsLow({}, () => "notLow", {}), { count: false, why: "notLow" });
});

test("the advice uses the chosen meal count and percentages", () => {
  const row = { count: 3, ideal: 18.5, current: 17.5, used: 17.5, kind: "time" };
  assert.equal(ratioAdvice(row).state, "less");
  assert.equal(ratioAdvice(row, { minMeals: 4 }).state, "few");
  assert.equal(ratioAdvice(row, { closePct: 10 }).state, "close");
});
