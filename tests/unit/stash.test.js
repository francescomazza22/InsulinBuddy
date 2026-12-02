// Next prescription (2.101.0): when to ask for needles, pens and sensors to keep a 3-month stash.
import test from "node:test";
import assert from "node:assert/strict";
import { suppliesRule, SUPPLIES_DEFAULTS, enableSupplies, addBox, replay, usageRates, coverDays, stashPlan, MONTH_DAYS } from "../../js/supplies.js";
import { makeBasalEntry } from "../../js/history.js";

const DAY = 86400000;
const NOW = new Date(2026, 11, 2, 12, 0).getTime();   // local noon, 2 Dec 2026
const iso = add => { const d = new Date(2026, 11, 2 + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const meal = (ts, mealDose) => ({ id: `m${ts}`, ts, mealType: "lunch", items: [], totalCarbs: 40, mealDose, correctionDose: 0, noInsulin: false });
const basal = (ts, units) => makeBasalEntry({ units, ts, slot: "pm", now: ts });
// 14 days: 4 meals of 5u and one 10u basal a day = 5 injections, 20u bolus, 10u basal a day
const log = (days = 14) => { const h = []; for (let d = days; d >= 1; d--) { const t = NOW - d * DAY; for (let k = 0; k < 4; k++) h.push(meal(t + k * 3600000, 5)); h.push(basal(t + 5 * 3600000, 10)); } return h; };
const pens = { bolus: { capacity: 300, discardDays: null }, basal: { capacity: 300, discardDays: 28 } };
const on = () => enableSupplies(SUPPLIES_DEFAULTS, NOW - 30 * DAY);
const box = (s, o) => addBox(s, { place: "london", ...o }, NOW - 20 * DAY);

test("use a day comes from the log: needles per injection, pens by units (or the days a pen may be open), sensors by wear", () => {
  const r = usageRates(log(), { now: NOW, pens, sensorDays: 15 });
  assert.equal(r.days, 14);
  assert.equal(Math.round(r.needles * 100) / 100, 5);
  assert.equal(Math.round(r.bolusUnits * 100) / 100, 20);
  assert.equal(Math.round(r.basalUnits * 100) / 100, 10);
  assert.equal(Math.round(r.bolusPen * 1e4) / 1e4, Math.round((20 / 300) * 1e4) / 1e4);
  assert.equal(Math.round(r.basalPen * 1e4) / 1e4, Math.round((1 / 28) * 1e4) / 1e4, "10u a day empties a pen in 30 days, but it's thrown away after 28");
  assert.equal(r.sensors, 1 / 15);
});

test("only the last 4 weeks count, and under 3 days of log is too little to go on", () => {
  const old = log(60);
  assert.equal(usageRates(old, { now: NOW, pens }).days, 28);
  const two = log(2);
  const r = usageRates(two, { now: NOW, pens, sensorDays: 15 });
  assert.equal(r.needles, null);
  assert.equal(r.bolusPen, null);
  assert.equal(r.sensors, 1 / 15, "sensors don't need the log");
});

test("cover: boxes are used expiring-first, and what would expire before its turn is counted as wasted", () => {
  const lots = [{ id: "a", left: 100, expiry: null, addedAt: 1 }, { id: "b", left: 100, expiry: iso(10), addedAt: 2 }];
  const c = coverDays(lots, 5, NOW);
  // box b: usable until the end of day 10 = 11 days = 55 needles, 45 lost; then box a: 20 days
  assert.equal(c.wasted, 45);
  assert.equal(c.days, 31);
  assert.deepEqual(c.waste.map(w => [w.id, w.lost]), [["b", 45]]);
  assert.equal(coverDays([{ id: "x", left: 10, expiry: iso(-1), addedAt: 1 }], 5, NOW).days, 0, "an expired box doesn't count");
  assert.equal(coverDays(lots, 0, NOW), null);
});

test("plan: ask once you are down to 3 months plus the days it takes to arrive, for 3 months of use", () => {
  let s = on();
  for (let i = 0; i < 10; i++) s = box(s, { item: "needles", count: 100 });   // 1000 needles at 5 a day = 200 days
  const r = suppliesRule(s);
  const p = stashPlan(r, replay(r, [], NOW), { needles: 5 }, { now: NOW });
  const n = p.items[0];
  assert.equal(p.keepDays, Math.round(3 * MONTH_DAYS));
  assert.equal(n.cover, 200);
  assert.equal(n.askIn, 200 - 91 - 7);
  assert.equal(n.askOn, iso(102));
  assert.equal(n.due, false);
  assert.equal(n.ask, 500, "3 months = 455 needles, rounded up to whole boxes of 100");
  assert.equal(n.askBoxes, 5);
  assert.equal(p.next, iso(102));
  assert.equal(p.due.length, 0);
});

test("plan: short of the stash, ask now for 3 months plus what is missing", () => {
  let s = on();
  for (let i = 0; i < 3; i++) s = box(s, { item: "needles", count: 100 });   // 60 days
  const r = suppliesRule(s);
  const n = stashPlan(r, replay(r, [], NOW), { needles: 5 }, { now: NOW }).items[0];
  assert.equal(n.due, true);
  assert.equal(n.askOn, iso(0));
  assert.equal(n.ask, 700, "5 × (91 + (98 − 60)) = 645, so 7 boxes");
});

test("plan: every place counts (the travel kit too); the pen or sensor in use comes first; backups and other insulins apart", () => {
  let s = on();
  s = box(s, { item: "sensors", insulin: "libre3", count: 6 });
  s = addBox(s, { place: "bologna", item: "sensors", insulin: "libre3", count: 2 }, NOW - 20 * DAY);
  s = box(s, { item: "sensors", insulin: "libre2", count: 1 });
  s = box(s, { item: "basalPen", insulin: "lantus", count: 5 });
  s = box(s, { item: "basalPen", insulin: "levemir", count: 5 });
  const r = suppliesRule(s);
  const p = stashPlan(r, replay(r, [], NOW), { sensors: 1 / 15, basalPen: 1 / 28 }, { now: NOW, sensorType: "libre3", basalInsulin: "lantus", inUse: { sensors: 5, basalPen: 10 } });
  const sn = p.items.find(i => i.item === "sensors"), bp = p.items.find(i => i.item === "basalPen");
  assert.equal(sn.have, 8);
  assert.equal(sn.backups, 1);
  assert.equal(sn.cover, 125, "5 days on the one worn, then 8 × 15");
  assert.equal(sn.askIn, 125 - 98);
  assert.equal(bp.have, 5, "the Levemir pens don't count for Lantus");
  assert.equal(bp.cover, 150);
  assert.equal(p.items.some(i => i.item === "needles" || i.item === "bolusPen"), false, "only what you keep boxes of");
});

test("plan: without enough log an item shows but has no date", () => {
  let s = box(on(), { item: "bolusPen", count: 5 });
  const r = suppliesRule(s);
  const p = stashPlan(r, replay(r, [], NOW), { bolusPen: null }, { now: NOW });
  assert.equal(p.items[0].cover, null);
  assert.equal(p.next, null);
});

test("the stash setting: 1–12 months, 0–60 days to arrive; anything else gives 3 months and a week", () => {
  assert.deepEqual(suppliesRule(null).stash, { months: 3, leadDays: 7 });
  assert.deepEqual(suppliesRule({ stash: { months: 6, leadDays: 14 } }).stash, { months: 6, leadDays: 14 });
  assert.deepEqual(suppliesRule({ stash: { months: 0, leadDays: 100 } }).stash, { months: 3, leadDays: 7 });
  assert.deepEqual(suppliesRule({ stash: { months: "4", leadDays: "0" } }).stash, { months: 4, leadDays: 0 });
});
