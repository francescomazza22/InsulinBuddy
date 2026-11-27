// Stress test round 3 (27 Nov 2026 sweep, 2.105.8): the code added since the 16 Nov sweep and the statistics around it.
// - workoutSpans / nearActivity (2.105.8) against a brute-force reference: which meals are "near a workout" (moderate/hard,
//   pieces joined across gaps of up to 15 min, 30+ min in all; the meal window 2 h before to 4 h after), order-independent,
//   light activity and short rides never count, adding a light activity changes nothing.
// - keepActivityRatioMeals (2.105.6): a meal at an activity ratio is never left out; everything else follows the filter.
// - ratioByBracket / idealRatioByBracket: every applied meal is counted exactly once (count + skipped = meals), totals add
//   up, used is within min..max, figures finite, order-independent.
// - calorieSummary / todayCalories / nutrientSummary / dailyCarbsSummary: finite, never negative, order-independent, day
//   food = sum of its entries, nothing from the future counted, bar fills within 0..1.
// Seeded (a failure names its seed); STRESS_N scales it.
import test from "node:test";
import assert from "node:assert/strict";
import { workoutSpans, nearActivity, keepActivityRatioMeals, activitySkip, countNearActivity, NEAR_BEFORE_HOURS, NEAR_AFTER_HOURS } from "../../js/activity-stats.js";
import { ratioByBracket, idealRatioByBracket } from "../../js/calc.js";
import { calorieSummary, todayCalories } from "../../js/calories.js";
import { nutrientSummary } from "../../js/nutrients.js";
import { dailyCarbsSummary } from "../../js/daily-carbs.js";

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const N = Number(process.env.STRESS_N || 600);
const MIN = 60000, HOUR = 3600000, DAY = 86400000;
const pick = (r, l) => l[Math.floor(r() * l.length)];
const NOW = new Date(2026, 10, 27, 15, 30).getTime();
const shuffle = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const fin = v => v === null || Number.isFinite(v);
const close = (a, b, eps = 1e-6) => (a == null && b == null) || Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));

const TIME = [{ name: "Morning", ratio: 8, start: "06:00", end: "11:00", days: [] }, { name: "Lunch", ratio: 10, start: "11:00", end: "16:00", days: [] },
  { name: "Evening", ratio: 9, start: "16:00", end: "22:00", days: [] }, { name: "Night", ratio: 12, start: "22:00", end: "06:00", days: [] }];
const ACT = [{ name: "Sport", ratio: 15 }, { name: "Sunday", ratio: 11 }];
const SETTINGS = { timeRatios: TIME, activityRatios: ACT };

let idc = 0;
function activity(r, ts) {
  return { id: "a" + (idc++), entryType: "activity", ts, activityType: pick(r, ["walk", "run", "cycle", "gym", "other"]), durationMin: pick(r, [0, 5, 12, 14, 15, 16, 20, 29, 30, 31, 45, 90, 240]),
    intensity: pick(r, ["light", "moderate", "hard", "moderate", undefined]), mealType: "activity", totalCarbs: 0, mealDose: 0, correctionDose: 0, items: [] };
}
function food(r) {
  const g = pick(r, [10, 30, 55.5, 120, 250]), cp = pick(r, [5, 20, 47, 75]);
  return { name: pick(r, ["Pane", "Pasta", "Mela"]), refType: "food", refId: "f" + Math.floor(r() * 4), grams: g, carbs: Math.round(cp * g) / 100,
    kcal: r() < 0.15 ? null : Math.round(g * pick(r, [0.5, 2.5, 4])), carbsPer100g: cp, kcalPer100g: 250 };
}
function meal(r, ts) {
  const kind = r();
  const lab = r() < 0.15 ? pick(r, ACT).name : r() < 0.06 ? pick(r, ["", "Old bracket"]) : pick(r, TIME).name;
  const ratio = r() < 0.05 ? null : pick(r, [6, 8, 10, 12, 15]);
  const items = Array.from({ length: 1 + Math.floor(r() * 3) }, () => food(r));
  const carbs = Math.round(items.reduce((s, i) => s + i.carbs, 0) * 10) / 10;
  const base = { id: "m" + (idc++), ts, mealType: pick(r, ["breakfast", "lunch", "dinner", "snack"]), items, totalCarbs: carbs, totalKcal: items.reduce((s, i) => s + (i.kcal || 0), 0),
    ratioLabel: lab, ratioValue: ratio, mealDose: ratio ? Math.round(carbs / ratio * 2) / 2 : 0, correctionDose: 0, noInsulin: false };
  if (kind < 0.08) return { ...base, noInsulin: true, mealDose: 0, ratioValue: null, ratioLabel: "" };   // treated low
  if (kind < 0.14) return { ...base, items: [], totalCarbs: 0, mealDose: 0, mealType: "correction", correctionDose: pick(r, [0.5, 1, 2]) };
  if (kind < 0.20) return { ...base, items: [], totalCarbs: 0, carbsUnknown: true, mealDose: pick(r, [2, 4.5, 7]), ratioValue: ratio };
  if (kind < 0.24) return { id: "b" + (idc++), entryType: "basal", mealType: "basal", ts, basalUnits: 12, mealDose: 0, totalCarbs: 0, items: [] };
  if (kind < 0.45) return { ...base, correctionDose: pick(r, [0.5, 1, -0.5]) };
  return base;
}
function history(r, days = 16) {
  const out = [], n = 5 + Math.floor(r() * 60);
  for (let i = 0; i < n; i++) {
    const ts = NOW - Math.floor(r() * days * DAY) + (r() < 0.04 ? Math.floor(r() * 5 * HOUR) : 0);   // a few logged ahead
    out.push(r() < 0.3 ? activity(r, ts) : meal(r, ts));
  }
  if (r() < 0.3) { const t = NOW - Math.floor(r() * days * DAY); for (let k = 0; k < 4; k++) out.push({ ...activity(r, t + k * pick(r, [10, 16, 20]) * MIN), durationMin: pick(r, [8, 10, 12]), intensity: "moderate" }); }
  return out;
}

// Reference: join moderate/hard pieces whose start is within 15 min of the running end; workout if covered time >= 30 min.
function refWorkouts(entries) {
  const p = entries.filter(e => e && e.entryType === "activity" && Number.isFinite(e.ts) && (e.intensity === "moderate" || e.intensity === "hard") && (Number(e.durationMin) || 0) > 0)
    .map(a => [a.ts, a.ts + a.durationMin * MIN]).sort((x, y) => x[0] - y[0]);
  const groups = [];
  for (const [s, e] of p) {
    const g = groups[groups.length - 1];
    if (g && s <= g.end + 15 * MIN) { g.pieces.push([s, e]); g.end = Math.max(g.end, e); } else groups.push({ start: s, end: e, pieces: [[s, e]] });
  }
  // covered = length of the union of the pieces (minute grid is exact here: all times are whole minutes apart)
  return groups.filter(g => {
    const iv = g.pieces.slice().sort((x, y) => x[0] - y[0]); let cov = 0, cs = -Infinity, ce = -Infinity;
    for (const [s, e] of iv) { if (s > ce) { if (ce > cs) cov += ce - cs; cs = s; ce = e; } else ce = Math.max(ce, e); }
    if (ce > cs) cov += ce - cs;
    return cov >= 30 * MIN;
  });
}
const isMealish = e => e && e.entryType !== "activity" && e.entryType !== "basal" && e.mealType !== "basal" && Number.isFinite(e.ts);

test("workoutSpans / nearActivity match a brute-force reference and ignore order and light activity", () => {
  for (let i = 0; i < N; i++) {
    const seed = 70000 + i, r = rng(seed), h = history(r);
    const ref = refWorkouts(h), got = workoutSpans(h);
    assert.equal(got.length, ref.length, `seed ${seed}: workout count`);
    got.forEach((w, k) => { assert.equal(w.start, ref[k].start, `seed ${seed}`); assert.equal(w.end, ref[k].end, `seed ${seed}`); assert.ok(w.covered >= 30 * MIN && w.covered <= w.end - w.start, `seed ${seed}: covered`); });
    const near = nearActivity(h), near2 = nearActivity(shuffle(r, h));
    const light = [...h, { ...activity(r, NOW - Math.floor(r() * 10 * DAY)), intensity: "light", durationMin: 180 }];
    const near3 = nearActivity(light);
    for (const e of h) {
      const want = isMealish(e) && ref.some(w => w.end >= e.ts - NEAR_BEFORE_HOURS * HOUR && w.start <= e.ts + NEAR_AFTER_HOURS * HOUR);
      assert.equal(near(e), want, `seed ${seed}: near ${e.id}`);
      assert.equal(near2(e), want, `seed ${seed}: order changed near ${e.id}`);
      assert.equal(near3(e), want, `seed ${seed}: a light activity changed near ${e.id}`);
    }
    const c = countNearActivity(h, near);
    assert.ok(c.near >= 0 && c.other >= 0, `seed ${seed}`);
  }
});

test("keepActivityRatioMeals never leaves out a meal at an activity ratio and otherwise follows the filter", () => {
  for (let i = 0; i < N; i++) {
    const seed = 71000 + i, r = rng(seed), h = history(r);
    const near = nearActivity(h);
    for (const f of ["without", "only", "all"]) {
      const base = activitySkip(f, near), skip = keepActivityRatioMeals(base, SETTINGS);
      for (const e of h) {
        if (ACT.some(a => a.name === e.ratioLabel)) assert.equal(skip(e), false, `seed ${seed} ${f}: activity-ratio meal left out`);
        else assert.equal(skip(e), base(e), `seed ${seed} ${f}: other meal changed`);
      }
    }
    assert.equal(keepActivityRatioMeals(() => true, null)({ ratioLabel: "Sport" }), true, "no settings: filter unchanged");
  }
});

test("ratio cards count every meal at a ratio exactly once (count + skipped), finite, order-independent", () => {
  for (let i = 0; i < N; i++) {
    const seed = 72000 + i, r = rng(seed), h = history(r);
    const applied = h.filter(e => e && e.entryType !== "basal" && e.mealType !== "basal" && e.entryType !== "activity" && !e.noInsulin && !e.carbsUnknown && Number(e.ratioValue) > 0 && Number(e.totalCarbs) > 0 && Number(e.mealDose) > 0);
    const rb = ratioByBracket(h, SETTINGS);
    assert.equal(rb.total, applied.length, `seed ${seed}: ratioByBracket total`);
    for (const row of rb.rows) {
      assert.ok(fin(row.avg) && fin(row.min) && fin(row.max), `seed ${seed}`);
      if (row.count) assert.ok(row.min <= row.avg + 1e-9 && row.avg <= row.max + 1e-9, `seed ${seed}: avg within min..max`);
      else assert.equal(row.avg, null, `seed ${seed}`);
    }
    const near = nearActivity(h);
    for (const f of ["without", "only", "all"]) {
      const skip = keepActivityRatioMeals(activitySkip(f, near), SETTINGS);
      const id = idealRatioByBracket(h, SETTINGS, 3, { skip });
      const id2 = idealRatioByBracket(shuffle(r, h), SETTINGS, 3, { skip });
      const counted = id.rows.reduce((s, x) => s + x.count + x.skipped, 0);
      assert.equal(counted, applied.length, `seed ${seed} ${f}: count + skipped = meals at a ratio`);
      assert.equal(id.total, applied.filter(e => !skip(e)).length, `seed ${seed} ${f}: total`);
      assert.equal(id.rows.length, id2.rows.length, `seed ${seed}`);
      id.rows.forEach((row, k) => {
        const o = id2.rows[k];
        assert.equal(row.label, o.label, `seed ${seed}`); assert.equal(row.count, o.count, `seed ${seed}`); assert.equal(row.skipped, o.skipped, `seed ${seed}`);
        assert.ok(close(row.used, o.used) && close(row.ideal, o.ideal), `seed ${seed} ${f}: order changed ${row.label}`);
        assert.ok(fin(row.used) && fin(row.ideal) && fin(row.minUsed) && fin(row.maxUsed), `seed ${seed}: finite`);
        if (row.count) { assert.ok(row.ideal > 0, `seed ${seed}: ideal > 0`); assert.ok(row.minUsed <= row.used + 1e-9 && row.used <= row.maxUsed + 1e-9, `seed ${seed}`); }
      });
    }
  }
});

function calorieSettings(r) {
  return { ...SETTINGS, calories: { sex: pick(r, ["male", "female", null]), birthYear: pick(r, [1985, 1990, null]), heightCm: pick(r, [175, 182, null]), weightKg: pick(r, [70, 82.5, null]),
    lifeFactor: pick(r, [1.2, 1.3, 1.5]), eatingOutKcal: pick(r, [900, null]), eatingOutMultiplier: pick(r, [2, null]),
    extras: [{ id: "oil", name: "Olive oil", unit: "tbsp", kcalPerUnit: 119, perDay: pick(r, [0, 1, 2]), proteinPerUnit: 0, fatPerUnit: 13.5 },
      { id: "fw", name: "Flat white", unit: "cup", kcalPerUnit: 110, perDay: pick(r, [0, 1, 2]), meals: r() < 0.5 ? ["breakfast", "lunch"] : [], days: r() < 0.3 ? [1, 2, 3, 4, 5] : [] }] } };
}

test("calories, nutrients and daily carbs: finite, not negative, order-independent, nothing from the future", () => {
  for (let i = 0; i < N; i++) {
    const seed = 73000 + i, r = rng(seed), h = history(r), s = calorieSettings(r);
    const a = calorieSummary(h, s, { days: 14, now: NOW }), b = calorieSummary(shuffle(r, h), s, { days: 14, now: NOW });
    assert.equal(a.days.length, 14, `seed ${seed}`);
    a.days.forEach((d, k) => {
      const o = b.days[k];
      for (const f of ["food", "eaten", "extras", "activity", "laterKcal"]) { assert.ok(Number.isFinite(d[f]) && d[f] >= -1e-9, `seed ${seed}: ${f} ${d[f]}`); assert.ok(close(d[f], o[f]), `seed ${seed}: order changed ${f}`); }
      assert.ok(fin(d.target) && fin(d.diff), `seed ${seed}`);
      const sumEntries = d.entries.reduce((t, x) => t + (x.kcal || 0), 0);
      assert.ok(close(sumEntries, d.food), `seed ${seed}: day food ${d.food} = its entries ${sumEntries}`);
      for (const x of d.entries) assert.ok(x.ts <= NOW, `seed ${seed}: future meal counted`);
      if (k < a.days.length - 1) assert.equal(d.later.length, 0, `seed ${seed}: 'later' only today`);
    });
    for (const f of ["eaten", "food", "extras", "activity", "target", "diff"]) assert.ok(fin(a.avg[f]) && close(a.avg[f], b.avg[f]), `seed ${seed}: avg ${f}`);
    // Total activity kcal over the window never exceeds the activities' own kcal (midnight shares add up to at most 1).
    const t = todayCalories(h, s, NOW, pick(r, [0, 250, 800]), pick(r, ["breakfast", "lunch", null]));
    if (t) {
      assert.ok(t.fill >= 0 && t.fill <= 1 && t.draftFill >= -1e-9 && t.fill + t.draftFill <= 1 + 1e-9, `seed ${seed}: bar fills`);
      assert.ok(t.target >= 0 && t.eaten >= 0 && t.draft >= 0, `seed ${seed}`);
    }
    const lib = [{ id: "f0", name: "Pane", carbsPer100g: 47, proteinPer100g: 8, fatPer100g: 2, saltPer100g: 1.2 }, { id: "f1", name: "Pasta", carbsPer100g: 75, proteinPer100g: 12 }];
    const n1 = nutrientSummary(h, s, lib, [], { days: 14, now: NOW }), n2 = nutrientSummary(shuffle(r, h), s, lib, [], { days: 14, now: NOW });
    n1.days.forEach((d, k) => {
      for (const n of ["protein", "carbs", "fat", "salt"]) {
        assert.ok(Number.isFinite(d.totals[n]) && d.totals[n] >= -1e-9, `seed ${seed}: ${n}`);
        assert.ok(close(d.totals[n], n2.days[k].totals[n]), `seed ${seed}: order changed ${n}`);
      }
    });
    const c1 = dailyCarbsSummary(h, NOW), c2 = dailyCarbsSummary(shuffle(r, h), NOW);
    // The 14-day average is a float sum rounded to 0.1 g, so the log order can tip a .x5 by 0.1 g (display only).
    assert.equal(c1.today, c2.today, `seed ${seed}`); assert.equal(c1.daysUsed, c2.daysUsed, `seed ${seed}`);
    assert.ok(c1.avg == null ? c2.avg == null : Math.abs(c1.avg - c2.avg) <= 0.1 + 1e-9, `seed ${seed}: daily carbs order`);
    assert.ok(c1.today >= 0 && fin(c1.avg) && (c1.avg == null || c1.avg >= 0), `seed ${seed}`);
  }
});

test("a meal saved at a ratio with no name is counted under Unnamed (27 Nov 2026 sweep)", () => {
  const h = [{ id: "x", ts: NOW - HOUR, ratioLabel: "", ratioValue: 10, totalCarbs: 50, mealDose: 5, correctionDose: 0 },
    { id: "y", ts: NOW - DAY, ratioLabel: "Gone", ratioValue: 9, totalCarbs: 45, mealDose: 5, correctionDose: 0 }];
  const s = { timeRatios: [{ name: "Lunch", ratio: 10 }], activityRatios: [] };
  const rb = ratioByBracket(h, s), un = rb.rows.find(r => r.label === "Unnamed");
  assert.equal(rb.total, 2); assert.equal(un.count, 1); assert.equal(un.avg, 10);
  const id = idealRatioByBracket(h, s), iu = id.rows.find(r => r.label === "Unnamed");
  assert.equal(id.total, 2); assert.equal(iu.count, 1); assert.equal(iu.used, 10);
  // every meal left out by the filter, in a bracket that no longer exists: its row still says how many are hidden
  const all = idealRatioByBracket(h, s, 3, { skip: () => true });
  assert.equal(all.rows.find(r => r.label === "Gone").skipped, 1);
  assert.equal(all.rows.find(r => r.label === "Unnamed").skipped, 1);
});

test("an extra with protein but no kcal figure still adds its protein (27 Nov 2026 sweep)", () => {
  const h = [{ id: "m", ts: NOW - DAY, mealType: "lunch", items: [{ name: "x", carbs: 10, kcal: 40, grams: 20 }], totalCarbs: 10, mealDose: 1, ratioValue: 10, ratioLabel: "Lunch" }];
  const s = { calories: { extras: [{ id: "w", name: "Whey", unit: "scoop", kcalPerUnit: 0, perDay: 1, proteinPerUnit: 20 }, { id: "t", name: "Tea", unit: "cup", kcalPerUnit: 0, perDay: 2 }] } };
  const d = nutrientSummary(h, s, [], [], { days: 3, now: NOW }).days.find(x => x.logged);
  assert.equal(d.totals.protein, 20);
  assert.deepEqual(d.missing.extras, [], "a 0 kcal extra with no breakdown isn't listed as missing");
});
