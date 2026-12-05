// Trends stress test (2.113.1). Francesco: "stress test thoroughly the calcs and the buttons to make sure calcs are coherent,
// correct and reflecting the filtering". Random histories with every kind of entry (meals, best-guess carbs, Eating Out,
// treated lows, corrections, low-glucose reductions, extra corrections, basal, light/moderate/hard activity, entries at
// midnight, across clock changes, a few in the future) are run through what the Trends screen uses (js/calc.js,
// js/activity-stats.js, js/carb-guess.js, js/insights.js) for 7/14/30 days x Without/Near/All x Counted/All guesses, and
// compared with reference maths written here from the rules alone. Then coherence: what must not move with a chip doesn't,
// what must move does, and meals are conserved (Without + Near = All) in every card that takes the filter.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTrendBuckets, summarizeTrends, mealTypeBreakdown, idealRatioByBracket, ratioWasApplied } from "../../js/calc.js";
import { nearActivity, activitySkip, countNearActivity, tileMeals, ACTIVITY_FILTERS } from "../../js/activity-stats.js";
import { guessSkip, anySkip, guessSummary, GUESS_FILTERS } from "../../js/carb-guess.js";
import { postMealCurves, outcomeByBracket } from "../../js/insights.js";

import { MIN, HOUR, DAY, rng, pick, r1, NOWS, history, localDay, reference, isGuessRef } from "./trend-fixture.js";

process.env.TZ = "Europe/London";
const N = Number(process.env.STRESS_N || 150);

function screen(h, days, now, actF, guessF) {
  const { buckets, inRange, todayKey } = buildTrendBuckets(h, days, now);
  const near = nearActivity(h);
  const chips = countNearActivity(tileMeals(inRange), near);
  const g = guessSummary(inRange);
  const effAct = chips.near > 0 ? actF : "all", effGuess = g.guessed > 0 ? guessF : "all";   // as app.js: no such meals, no filter
  const skip = anySkip(guessSkip(effGuess), activitySkip(effAct, near));
  return { buckets, inRange, todayKey, near, chips, g, skip, effAct, effGuess, sum: summarizeTrends(buckets, inRange, todayKey, { skip }) };
}

test("every tile matches the reference maths, for every period and every chip", () => {
  let checked = 0, gpuMoved = 0;
  for (let i = 0; i < N; i++) {
    const r = rng(9100 + i), now = pick(r, NOWS).getTime(), h = history(r, now);
    for (const days of [7, 14, 30]) for (const actF of ACTIVITY_FILTERS) for (const guessF of GUESS_FILTERS) {
      const s = screen(h, days, now, actF, guessF), tag = `seed ${9100 + i} ${days}d ${actF}/${guessF}`;
      const ref = reference(h, days, now, s.skip);
      assert.equal(s.inRange.length, ref.inRange.length, `${tag}: entries in range`);
      assert.ok(s.inRange.every(e => e.ts < localDay(now) + DAY * 1.1 && localDay(e.ts) <= localDay(now)), `${tag}: nothing from tomorrow`);
      assert.equal(s.sum.regularMeals, ref.meals.length, `${tag}: meals logged`);
      assert.ok(Math.abs(s.sum.avgCarbs - ref.avgCarbs) < 1e-6, `${tag}: avg carbs ${s.sum.avgCarbs} vs ${ref.avgCarbs}`);
      assert.ok(Math.abs(s.sum.avgDose - ref.avgDose) < 1e-6, `${tag}: avg dose ${s.sum.avgDose} vs ${ref.avgDose}`);
      assert.equal(s.sum.avgDays, ref.avgDays, `${tag}: days averaged`);
      assert.equal(s.sum.corrections, ref.corrections, `${tag}: corrections`);
      assert.equal(s.sum.lows, ref.lows, `${tag}: lows`);
      assert.equal(s.sum.gPerU, ref.gPerU, `${tag}: carbs per unit`);
      // Day by day (the bars and what a tapped day says), best-guess grams included
      s.buckets.forEach((b, k) => {
        const d = ref.perDay[k];
        assert.equal(b.key, d.k, `${tag}: day ${k} is a local midnight`);
        assert.equal(b.entries, d.n, `${tag}: day ${k} entries`);
        assert.ok(Math.abs(b.carbs - d.carbs) < 1e-9 && Math.abs(b.dose - d.dose) < 1e-9, `${tag}: day ${k} totals`);
        assert.ok(Math.abs(b.mealCarbs + b.lowCarbs - b.carbs) < 1e-9 && Math.abs(b.meal + b.corr - b.dose) < 1e-9, `${tag}: day ${k} parts add up`);
        assert.ok(Math.abs(b.guessCarbs - d.guess) < 1e-9, `${tag}: day ${k} best-guess grams`);
      });
      // Chips: the same meals as Meals logged
      assert.equal(s.chips.near + s.chips.other, s.sum.regularMeals, `${tag}: All meals chip = Meals logged`);
      assert.equal(s.chips.near, ref.meals.filter(s.near).length, `${tag}: Near activity chip`);
      assert.equal(s.g.guessed, s.inRange.filter(isGuessRef).length, `${tag}: best-guess count`);
      checked++;
    }
    // Coherence across chips for one period
    const base = screen(h, 14, now, "all", "all").sum;
    const gpus = new Set();
    for (const actF of ACTIVITY_FILTERS) for (const guessF of GUESS_FILTERS) {
      const x = screen(h, 14, now, actF, guessF).sum;
      for (const k of ["regularMeals", "avgCarbs", "avgDose", "corrections", "lows", "avgDays"]) assert.equal(x[k], base[k], `seed ${9100 + i}: ${k} must not move with the chips`);
      gpus.add(x.gPerU);
    }
    if (gpus.size > 1) gpuMoved++;
  }
  assert.equal(checked, N * 18);
  assert.ok(gpuMoved > N * 0.5, `carbs per unit should move with the chips on most histories (moved on ${gpuMoved} of ${N})`);
});

test("carbs per unit for All meals sits between Without and Near (it is their carbs-weighted blend)", () => {
  for (let i = 0; i < N; i++) {
    const r = rng(9400 + i), now = pick(r, NOWS).getTime(), h = history(r, now);
    for (const days of [7, 14, 30]) {
      const parts = ACTIVITY_FILTERS.map(f => reference(h, days, now, activitySkip(f, nearActivity(h))));
      const [w, o, a] = parts;   // without, only, all
      assert.ok(Math.abs(w.units + o.units - a.units) < 1e-9 && Math.abs(w.carbs + o.carbs - a.carbs) < 1e-9, `seed ${9400 + i} ${days}d: units and carbs split exactly`);
      if (w.gPerU != null && o.gPerU != null) {
        const lo = Math.min(w.gPerU, o.gPerU) - 0.05, hi = Math.max(w.gPerU, o.gPerU) + 0.05;
        assert.ok(a.gPerU >= lo && a.gPerU <= hi, `seed ${9400 + i} ${days}d: all ${a.gPerU} not between ${w.gPerU} and ${o.gPerU}`);
      }
    }
  }
});

test("meal-type breakdown: carbs per unit follows the chips, averages don't, and it agrees with the tile", () => {
  for (let i = 0; i < N; i++) {
    const r = rng(9700 + i), now = pick(r, NOWS).getTime(), h = history(r, now);
    const near = nearActivity(h);
    const { inRange } = buildTrendBuckets(h, 30, now);
    const all = mealTypeBreakdown(inRange);
    for (const f of ACTIVITY_FILTERS) {
      const skip = activitySkip(f, near), rows = mealTypeBreakdown(inRange, undefined, { skip });
      assert.deepEqual(rows.map(x => [x.type, x.count, x.avgCarbs, x.avgDose]), all.map(x => [x.type, x.count, x.avgCarbs, x.avgDose]), `seed ${9700 + i} ${f}: averages keep every meal`);
      let carbs = 0, units = 0;
      for (const row of rows) {
        const list = inRange.filter(e => e.mealType === row.type && !e.noInsulin && e.totalCarbs > 0 && e.mealDose > 0 && !skip(e));
        const c = list.reduce((s, e) => s + e.totalCarbs, 0), u = list.reduce((s, e) => s + e.mealDose, 0);
        carbs += c; units += u;
        assert.equal(row.gPerUMeals, list.length, `seed ${9700 + i} ${f} ${row.type}: meals used`);
        assert.ok(u > 0 ? Math.abs(row.gPerU - c / u) < 1e-9 : row.gPerU === null, `seed ${9700 + i} ${f} ${row.type}: carbs per unit`);
      }
      // The four meal types are every dosed meal with carbs, so together they give the tile's figure
      const tile = summarizeTrends(...(({ buckets, inRange: ir, todayKey }) => [buckets, ir, todayKey])(buildTrendBuckets(h, 30, now)), { skip }).gPerU;
      assert.equal(units > 0 ? r1(carbs / units) : null, tile, `seed ${9700 + i} ${f}: breakdown and tile agree`);
    }
  }
});

test("meals are conserved in every card that takes the filter: Without + Near = All", () => {
  const settings = { timeRatios: [{ name: "Morning", start: "05:30", end: "11:00", ratio: 12 }, { name: "Lunch", start: "11:00", end: "15:00", ratio: 10 }, { name: "Evening", start: "15:00", end: "05:30", ratio: 15 }], activityRatios: [{ name: "Sport", ratio: 18 }] };
  for (let i = 0; i < Math.max(30, N / 3); i++) {
    const r = rng(9900 + i), now = pick(r, NOWS).getTime(), h = history(r, now);
    const readings = []; for (let t = now - 40 * DAY; t <= now; t += 5 * MIN) readings.push({ at: t, mgdl: Math.round(140 + 60 * Math.sin(t / (3 * HOUR)) + 20 * Math.sin(t / 7e6)) });
    const near = nearActivity(h);
    const { inRange } = buildTrendBuckets(h, 30, now);
    const run = f => {
      const skip = activitySkip(f, near);
      const ideal = idealRatioByBracket(inRange, settings, 3, { skip });
      const curve = postMealCurves(inRange, readings, { hours: 4, stepMin: 15, skip, minMeals: 1 });
      const allGroup = curve.groups.find(g => g.label === "All meals");
      return { ideal: ideal.total, skipped: ideal.rows.reduce((s, x) => s + x.skipped, 0), curve: allGroup ? allGroup.count : 0, outcome: outcomeByBracket(inRange, readings, { afterHours: 3, skip }).total };
    };
    const [w, o, a] = ACTIVITY_FILTERS.map(run);
    const tag = `seed ${9900 + i}`;
    for (const k of ["ideal", "curve", "outcome"]) assert.equal(w[k] + o[k], a[k], `${tag}: ${k} ${w[k]} + ${o[k]} != ${a[k]}`);
    assert.equal(a.skipped, 0, `${tag}: All meals hides nothing`);
    assert.equal(w.skipped, o.ideal, `${tag}: what Without hides is what Near shows`);
    assert.equal(a.ideal, inRange.filter(ratioWasApplied).length, `${tag}: every ratio-dosed meal is in the ideal ratio with All meals`);
  }
});
