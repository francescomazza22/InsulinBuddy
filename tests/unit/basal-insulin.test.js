import test from "node:test";
import assert from "node:assert/strict";
import { basalPlan, updatePlan, insulinName, planName, planSlots, entryBasalKind, sameBasalKind, planEntryFields, isLastBasalOfDay, BASAL_PLAN_DEFAULTS, BASAL_INSULINS } from "../../js/basal-insulin.js";
import { lastBasalDose, makeBasalEntry } from "../../js/history.js";
import { triggersSend } from "../../js/health-shortcut.js";
import { penStatus, newPen } from "../../js/pens.js";
import { normalizeState } from "../../js/state.js";

const NOW = Date.UTC(2026, 10, 30, 20, 0), H = 3600000;
const dose = (ago, units, slot, fields = {}) => ({ ...makeBasalEntry({ units, ts: NOW - ago, slot, now: NOW - ago }), ...fields });

test("plan: unknown values fall back; not set by default", () => {
  assert.deepEqual(basalPlan(null), BASAL_PLAN_DEFAULTS);
  assert.deepEqual(basalPlan({ insulin: "nope", perDay: 3, onceSlot: "noon" }), BASAL_PLAN_DEFAULTS);
  assert.deepEqual(basalPlan({ insulin: "lantus", perDay: "1", onceSlot: "am" }), { ...BASAL_PLAN_DEFAULTS, insulin: "lantus", perDay: 1, onceSlot: "am" });
  assert.equal(basalPlan({ customName: "<b>My\ninsulin</b>" }).customName, "bMyinsulin/b");
  assert.ok(BASAL_INSULINS.find(i => i.id === "toujeo").pen === 450);
});

test("the first insulin chosen is what older doses count as, and stays that", () => {
  let p = updatePlan(null, { insulin: "levemir" });
  assert.equal(p.legacyInsulin, "levemir");
  p = updatePlan(p, { insulin: "lantus" });
  assert.equal(p.insulin, "lantus");
  assert.equal(p.legacyInsulin, "levemir");
});

test("names and slots", () => {
  assert.equal(insulinName("lantus"), "Lantus");
  assert.equal(insulinName("other", " Semglee pen "), "Semglee pen");
  assert.equal(insulinName("other", ""), "Other");
  assert.equal(insulinName(null), "");
  assert.equal(planName({ insulin: "levemir" }), "Levemir");
  assert.deepEqual(planSlots({ perDay: 2 }), ["am", "pm"]);
  assert.deepEqual(planSlots({ perDay: 1, onceSlot: "am" }), ["am"]);
  assert.deepEqual(planSlots({ perDay: 1 }), ["pm"]);
});

test("Levemir twice a day -> Lantus twice a day -> Lantus once a day: doses are compared within their own kind", () => {
  const old = dose(30 * H, 12, "pm");   // logged before any type was chosen: counts as the first insulin chosen, twice a day
  const lev = dose(20 * H, 13, "pm", planEntryFields({ insulin: "levemir", perDay: 2 }));
  const lan2 = dose(10 * H, 9, "pm", planEntryFields({ insulin: "lantus", perDay: 2 }));
  const h = [old, lev, lan2];
  let plan = updatePlan(null, { insulin: "levemir" });
  assert.deepEqual(entryBasalKind(old, plan), { insulin: "levemir", name: "Levemir", perDay: 2 });
  assert.equal(lastBasalDose(h, "pm", sameBasalKind(plan)).units, 13);
  assert.equal(lastBasalDose(h.slice(0, 1), "pm", sameBasalKind(plan)).units, 12, "untyped old doses are Levemir");
  plan = updatePlan(plan, { insulin: "lantus" });
  assert.equal(lastBasalDose(h, "pm", sameBasalKind(plan)).units, 9);
  plan = updatePlan(plan, { perDay: 1, onceSlot: "pm" });
  assert.equal(lastBasalDose(h, "pm", sameBasalKind(plan)), null, "once a day is a new start, not compared with twice-a-day doses");
  assert.equal(lastBasalDose(h, "pm").units, 9, "no filter: as before");
});

test("no insulin chosen: everything matches, entries get no extra fields (unchanged behaviour)", () => {
  assert.equal(sameBasalKind(null)(dose(H, 5, "am", { basalInsulin: "lantus" })), true);
  assert.deepEqual(planEntryFields(null), {});
  assert.deepEqual(planEntryFields({ insulin: "other", customName: "X", perDay: 1 }), { basalInsulin: "other", basalPerDay: 1, basalInsulinName: "X" });
});

test("Other insulins with different names are kept apart", () => {
  const a = dose(H, 5, "pm", planEntryFields({ insulin: "other", customName: "Brand A" }));
  assert.equal(sameBasalKind({ insulin: "other", customName: "brand a" })(a), true);
  assert.equal(sameBasalKind({ insulin: "other", customName: "Brand B" })(a), false);
});

test("Apple Health once a day: with the evening dose when twice a day, with any basal when once a day", () => {
  const am = dose(H, 18, "am");
  assert.equal(triggersSend("nightly", am, { perDay: 2 }), false);
  assert.equal(triggersSend("nightly", am, { perDay: 1, onceSlot: "am" }), true);
  assert.equal(triggersSend("nightly", dose(H, 9, "pm")), true, "no plan: as before");
  assert.equal(isLastBasalOfDay({ entryType: "meal" }, { perDay: 1 }), false);
});

test("the basal pen only counts doses of its own insulin when given a match", () => {
  const h = [dose(2 * H, 10, "pm", { basalInsulin: "levemir" }), dose(H, 8, "pm", { basalInsulin: "lantus" })];
  const pen = newPen({ capacity: 300, prime: 2 }, NOW - 3 * H);
  assert.equal(penStatus(pen, h, { kind: "basal", now: NOW }).left, 278);
  assert.equal(penStatus(pen, h, { kind: "basal", now: NOW, match: e => e.basalInsulin === "lantus" }).left, 290);
});

test("the plan survives a saved state with only part of it", () => {
  const defaults = () => ({ settings: { basalPlan: { ...BASAL_PLAN_DEFAULTS }, insulinModel: {}, carbAbsorptionMinutes: {}, basalActivity: {}, basalBaseline: {}, calories: {} }, library: [], recipes: [], history: [] });
  assert.deepEqual(normalizeState({ settings: { basalPlan: { insulin: "lantus" } } }, defaults).settings.basalPlan, { ...BASAL_PLAN_DEFAULTS, insulin: "lantus" });
});
