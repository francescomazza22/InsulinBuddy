import test from "node:test";
import assert from "node:assert/strict";
import { basalChange, compareBasal, kindText } from "../../js/basal-compare.js";
import { updatePlan } from "../../js/basal-insulin.js";
const MIN = 60000, H = 60 * MIN, D = 24 * H, b0 = new Date(2026, 10, 1).getTime(), at = (d, h) => b0 + d * D + h * H;
const plan = updatePlan(updatePlan(null, { insulin: "levemir" }), { insulin: "lantus" });
const dose = (ts, u, o = {}) => ({ ts, entryType: "basal", mealType: "basal", basalDose: u, basalSlot: "pm", ...o });
const hist = [];
for (let d = 0; d < 20; d++) for (const [h, u] of [[7.5, 10], [22, 18]]) hist.push(dose(at(d, h), u, d < 10 ? (d < 5 ? {} : { basalInsulin: "levemir", basalPerDay: 2 }) : { basalInsulin: "lantus", basalPerDay: 2 }));
// Levemir nights dip to 60 at 03:00; Lantus nights sit at 130
const rs = []; for (let t = b0; t < at(20, 0); t += 5 * MIN) { const d = Math.floor((t - b0) / D), h = ((t - b0) % D) / H; rs.push({ at: t, mgdl: d < 11 ? (h >= 3 && h < 4 ? 60 : 110) : 130 }); }

test("the change is found, with untyped doses counted as the first insulin", () => {
  const c = basalChange(hist, plan);
  assert.equal(kindText(c.before.kind), "Levemir twice a day"); assert.equal(kindText(c.now.kind), "Lantus twice a day");
  assert.equal(c.now.since, at(10, 7.5)); assert.equal(c.before.from, at(0, 7.5));
});
test("before and after, leaving the first three days out", () => {
  const c = compareBasal(hist, rs, plan, { since: at(0, 0), now: at(20, 0) });
  assert.ok(c.changeInPeriod && !c.settling);
  assert.equal(c.now.from, at(13, 7.5));
  assert.equal(c.before.lowNights, c.before.nights); assert.equal(c.before.nights, 10);
  assert.equal(c.now.lowNights, 0); assert.equal(c.now.nights, 6);
  assert.equal(c.now.waking, 130); assert.equal(c.now.tir, 100); assert.equal(c.now.basalPerDay, 28);
});
test("going from twice to once a day is a change too", () => {
  const once = hist.concat(dose(at(20, 22), 24, { basalInsulin: "lantus", basalPerDay: 1 }));
  const c = compareBasal(once, rs, plan, { since: at(0, 0), now: at(20, 23) });
  assert.equal(kindText(c.nowKind), "Lantus once a day"); assert.equal(kindText(c.beforeKind), "Lantus twice a day");
  assert.ok(c.settling); assert.equal(c.now, null);
});
test("no change in the period, or no basal at all", () => {
  const c = compareBasal(hist, rs, plan, { since: at(13, 0), now: at(20, 0) });
  assert.equal(c.changeInPeriod, false); assert.equal(c.before, null); assert.ok(c.now.nights >= 5);
  assert.equal(compareBasal([], rs, plan, { since: 0 }), null);
});
