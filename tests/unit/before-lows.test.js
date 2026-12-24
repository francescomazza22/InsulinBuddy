import test from "node:test";
import assert from "node:assert/strict";
import { beforeLows } from "../../js/before-lows.js";
import { extendedGlucoseStats } from "../../js/glucose-stats.js";
const MIN = 60000, H = 60 * MIN, D = 24 * H, base = new Date(2026, 10, 2).getTime();
const at = (d, h) => base + d * D + h * H;
// readings every 5 min at 120, with a 20-minute dip to 60 at each time given
const readings = (days, dips) => { const out = []; for (let t = base; t < base + days * D; t += 5 * MIN) out.push({ at: t, mgdl: dips.some(x => t >= x && t < x + 20 * MIN) ? 60 : 120 }); return out; };
const bolus = (ts, o = {}) => ({ ts, mealType: "lunch", mealDose: 4, correctionDose: 0, totalCarbs: 40, ...o });
const run = ts => ({ ts, entryType: "activity", activityType: "run", durationMin: 60, mealDose: 0, correctionDose: 0 });

test("each low goes in the right group, at the edges of the windows", () => {
  const h = [bolus(at(0, 12)), run(at(1, 8)), bolus(at(2, 9)), run(at(2, 8)), { ts: at(3, 1), entryType: "basal", mealType: "basal", basalDose: 10 }, { ts: at(3, 2), noInsulin: true, totalCarbs: 20 }];
  const b = beforeLows(h, readings(4, [at(0, 16), at(0, 17), at(1, 15), at(1, 16), at(2, 11), at(3, 3)]));
  assert.deepEqual(b.lows.map(l => l.group).reverse(), ["bolus", "neither", "activity", "neither", "both", "neither"]);
  assert.equal(b.lows.length, extendedGlucoseStats(readings(4, [at(0, 16), at(0, 17), at(1, 15), at(1, 16), at(2, 11), at(3, 3)])).lowEvents.count);
  assert.equal(b.parts.reduce((s, p) => s + p.n, 0), 6);
  assert.equal(b.lows[0].lowest, 60); assert.equal(b.lows[0].minutes, 20);
});
test("rates use the hours spent in each group, and every hour is in exactly one", () => {
  const h = [0, 1, 2, 3, 4, 5].map(d => bolus(at(d, 12)));
  const b = beforeLows(h, readings(6, [at(0, 14), at(1, 14), at(2, 14), at(3, 3), at(4, 3), at(5, 3)]));
  const g = id => b.groups.find(x => x.id === id);
  assert.ok(Math.abs(b.groups.reduce((s, x) => s + x.hours, 0) - 144) < 0.01);
  assert.ok(Math.abs(g("bolus").hours - 24.5) < 0.6);
  assert.equal(g("bolus").n, 3); assert.equal(g("neither").n, 3);
  assert.ok(g("bolus").perDay > 4 * g("neither").perDay, "same count, far fewer hours");
  assert.equal(b.top, "bolus");
});
test("too little to compare names no group; doses are described", () => {
  const b = beforeLows([bolus(at(0, 10)), bolus(at(0, 12), { correctionDose: 1, extraDose: 1 }), bolus(at(0, 13), { mealDose: 3, carbsUnknown: true })], readings(1, [at(0, 13.5)]));
  assert.equal(b.top, null);
  assert.deepEqual(b.bolus, { n: 1, stacked: 1, correction: 1, extra: 1, eatingOut: 1 });
  assert.equal(b.lows[0].units, 12);
});
test("no readings, no lows, junk entries", () => {
  assert.equal(beforeLows([], []).lows.length, 0);
  assert.equal(beforeLows([null, {}, { ts: NaN }], readings(1, [])).lows.length, 0);
});
test("the sweep agrees with looking back from every reading (overlapping activities)", () => {
  const long = { ...run(at(0, 6)), durationMin: 300 }, h = [long, run(at(0, 7)), bolus(at(0, 20))];
  const g = beforeLows(h, readings(1, [])).groups;
  assert.ok(Math.abs(g.find(x => x.id === "activity").hours - 11) < 0.2, "06:00 to 17:00");
});
