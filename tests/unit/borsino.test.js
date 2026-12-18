// 2.149.0: My borsino: a few needles and the pens in use, always with you; each injection takes a needle from it
import test from "node:test";
import assert from "node:assert/strict";
import { suppliesRule, SUPPLIES_DEFAULTS, replay, addBox, openBox, switchPlace, enableSupplies, needlesLeft, setPouch, fillPouch, pouchPlan, pouchLeft, shownPlaces, homePlaces, addPlace, stashPlan, POUCH_ID, TRAVEL_ID } from "../../js/supplies.js";
const DAY = 86400000, H = 3600000, NOW = Date.UTC(2026, 11, 18, 12, 0);
const inj = ts => ({ id: `m${ts}`, ts, mealType: "lunch", items: [], totalCarbs: 40, mealDose: 4, correctionDose: 0, noInsulin: false });
const rp = (s, h = [], at = NOW) => replay(suppliesRule(s), h, at), left = (s, h, at) => pouchLeft(suppliesRule(s), rp(s, h, at));
const at = (s, id, h, t) => { const l = rp(s, h, t).lots.find(x => x.id === id); return needlesLeft(suppliesRule(s), l, h, t); };
function start(countNeedles = false) {   // b1 opened 5 days ago, b2 sealed
  let s = { ...enableSupplies(SUPPLIES_DEFAULTS, NOW - 20 * DAY), countNeedles };
  for (const e of ["2030-06-30", "2030-08-31"]) s = addBox(s, { place: "london", item: "needles", count: 100, expiry: e }, NOW - 20 * DAY);
  const [b1, b2] = suppliesRule(s).boxes.map(b => b.id);
  if (!countNeedles) s = openBox(s, b1, NOW - 5 * DAY, rp(s));
  return { s, b1, b2 };
}
test("always there, its needles unknown until counted; never a place you can be in, move to or rename", () => {
  const { s } = start(); assert.equal(left(s), null);
  const t = setPouch(s, { count: 8 }, [], NOW);
  assert.equal(left(t), 8); assert.equal(suppliesRule(t).pouch.size, 10);
  assert.ok(![...shownPlaces(t), ...homePlaces(t)].some(p => p.id === POUCH_ID));
  assert.equal(suppliesRule(switchPlace(t, POUCH_ID, NOW)).active, "london");
  assert.equal(suppliesRule({ places: [{ id: POUCH_ID, name: "x" }, { id: "london", name: "London" }] }).places.filter(p => p.id === POUCH_ID).map(p => p.name).join(), "My borsino", "once, under its own name");
  assert.equal(setPouch(s, { count: 101 }, [], NOW), null); assert.equal(setPouch(s, { count: -1 }, [], NOW), null);
  assert.ok(addPlace(t, "Office"));
});
test("every injection takes one from it, wherever you are; the box isn't charged for those", () => {
  const { s, b1 } = start(), before = [1, 2, 3].map(d => inj(NOW - d * DAY));   // 3 from the box
  let t = fillPouch(s, { from: "london", n: 10 }, before, NOW);
  assert.equal(left(t, before), 10); assert.equal(at(t, b1, before, NOW), 87, "100 − 3 used − 10 carried");
  t = switchPlace(t, "bologna", NOW + DAY);
  const h = [...before, inj(NOW + H), inj(NOW + 2 * H), inj(NOW + DAY + H)];
  assert.equal(left(t, h, NOW + 2 * DAY), 7, "two in London, one in Bologna");
  assert.equal(at(t, b1, h, NOW + 2 * DAY), 87);
  assert.equal(left(t, h.slice(0, -1), NOW + 2 * DAY), 8, "a deleted dose gives its needle back");
});
test("once it's empty, injections go by the box in use again", () => {
  const { s, b1 } = start(), t = fillPouch(s, { from: "london", n: 2 }, [], NOW), h = [1, 2, 3, 4].map(i => inj(NOW + i * H));
  assert.equal(left(t, h, NOW + DAY), 0); assert.equal(at(t, b1, h, NOW + DAY), 96);
  const c = start(true), u = fillPouch(c.s, { from: "london", n: 2 }, [], NOW);
  assert.equal(rp(u, h, NOW + DAY).lots.filter(l => l.place === "london").reduce((a, l) => a + l.left, 0), 196, "counted needles: same");
});
test("refilling: the box in use first, then the next one is opened; never more than there is", () => {
  const { s, b1, b2 } = start(), h = Array.from({ length: 95 }, (_, i) => inj(NOW - 5 * DAY + (i + 1) * 60000 * 10));
  const p = pouchPlan(suppliesRule(s), rp(s, h), h, { from: "london", n: 8 }, NOW);
  assert.deepEqual(p.takes.map(t => [t.lot.id, t.count, t.opens]), [[b1, 5, false], [b2, 3, true]]);
  const t = fillPouch(s, { from: "london", n: 8 }, h, NOW), lots = rp(t, h).lots;
  assert.equal(left(t, h), 8); assert.equal(at(t, b2, h, NOW), 97);
  assert.ok(lots.find(l => l.id === b2).open); assert.equal(lots.find(l => l.id === b1).left, 0, "the old box is finished");
  assert.ok(!lots.some(l => l.place === POUCH_ID && l.open), "loose needles aren't a box in use");
  assert.equal(fillPouch(s, { from: "bologna", n: 1 }, h, NOW), null);
  assert.equal(pouchPlan(suppliesRule(s), rp(s), [], { from: "london", n: 300 }, NOW).short, 100);
});
test("counting it again, and the next prescription", () => {
  const { s, b1 } = start();
  let t = setPouch(fillPouch(s, { from: "london", n: 10 }, [], NOW), { count: 6, size: 12 }, [], NOW + H);
  assert.equal(left(t, [], NOW + H), 6); assert.equal(suppliesRule(t).pouch.size, 12);
  const off = suppliesRule({ ...suppliesRule(t), pouch: { on: false, size: 12 } });
  assert.deepEqual(off.pouch, { size: 12 }, "it can't be switched off"); assert.equal(left(off, [], NOW + H), 6);
  const u = suppliesRule({ ...s, pouch: null }); assert.deepEqual(u.pouch, { size: 10 }); assert.equal(left(u), null);
  assert.equal(at(u, b1, [inj(NOW)], NOW + H), 99, "not counted yet: injections go by the box in use");
  assert.equal(stashPlan(suppliesRule(setPouch(s, { count: 10 }, [], NOW)), rp(setPouch(s, { count: 10 }, [], NOW)), { needles: 5 }, { now: NOW }).items[0].have, 210, "next prescription counts them");
});

test("a count typed in the same minute as a dose is what's left after that dose", () => {
  const { s } = start(), t0 = NOW + 5000, h = [inj(NOW)];
  assert.equal(left(setPouch(s, { count: 6 }, h, t0), h, t0), 6);
  assert.equal(left(setPouch(s, { count: 6 }, h, t0), [...h, inj(NOW + 60000)], NOW + 61000), 5);
});
