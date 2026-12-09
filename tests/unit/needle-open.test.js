// 2.126.0: opening a box of needles puts it "in use"; opening the next one marks the one in use as finished.
import test from "node:test";
import assert from "node:assert/strict";
import { SUPPLIES_DEFAULTS, suppliesRule, replay, placeStock, enableSupplies, addBox, openBox, fixLot, moveStock } from "../../js/supplies.js";

const DAY = 86400000, MIN = 60000;
const NOW = Date.UTC(2026, 11, 9, 20, 0);
const boxes = () => {
  let s = enableSupplies(SUPPLIES_DEFAULTS, NOW - 10 * DAY);
  s = { ...s, countNeedles: false };
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2030-06-30" }, NOW - 9 * DAY);
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2030-08-31" }, NOW - 9 * DAY + MIN);
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2030-08-31" }, NOW - 9 * DAY + 2 * MIN);
  return suppliesRule(s);
};
const stock = (s, now = NOW) => { const r = suppliesRule(s); return placeStock(r, "london", replay(r, [], now), { now }); };

test("opening a box puts it in use and takes it off the spare boxes", () => {
  const s0 = boxes();
  const id = s0.boxes[0].id;
  const s = openBox(s0, id, NOW - 5 * DAY);
  const st = stock(s);
  assert.ok(st.needles.inUse, "a box is in use");
  assert.equal(st.needles.inUse.id, id);
  assert.equal(st.needles.inUse.openedAt, NOW - 5 * DAY);
  assert.equal(st.needles.boxes, 2, "two spare boxes left");
  assert.ok(!st.needles.lots.some(l => l.id === id), "the open box isn't listed with the spares");
  assert.equal(st.needles.left, 300, "its needles still count until it's finished");
});

test("opening the next box marks the one in use as finished", () => {
  const s0 = boxes();
  const [a, b] = s0.boxes.map(x => x.id);
  let s = openBox(s0, a, NOW - 5 * DAY);
  s = openBox(s, b, NOW - DAY);
  const r = suppliesRule(s), rp = replay(r, [], NOW);
  const st = placeStock(r, "london", rp, { now: NOW });
  assert.equal(st.needles.inUse.id, b, "the new box is in use");
  const old = rp.lots.find(l => l.id === a);
  assert.equal(old.left, 0, "the old box is finished");
  assert.equal(old.finishedAt, NOW - DAY);
  assert.equal(st.needles.boxes, 1);
  assert.equal(st.needles.left, 200);
});

test("finishing the box in use without opening another leaves none in use", () => {
  const s0 = boxes();
  const a = s0.boxes[0].id;
  let s = openBox(s0, a, NOW - 5 * DAY);
  s = fixLot(s, a, { count: 0 }, NOW - DAY);
  const st = stock(s);
  assert.equal(st.needles.inUse, null);
  assert.equal(st.needles.boxes, 2);
});

test("a box in use in another place isn't finished by opening one here", () => {
  let s = boxes();
  s = addBox(s, { place: "bologna", item: "needles", count: 100, expiry: "2031-01-31" }, NOW - 8 * DAY);
  const bo = suppliesRule(s).boxes.find(b => b.place === "bologna").id;
  s = openBox(s, bo, NOW - 6 * DAY);
  s = openBox(s, suppliesRule(s).boxes[0].id, NOW - 2 * DAY);
  const r = suppliesRule(s), rp = replay(r, [], NOW);
  assert.equal(placeStock(r, "bologna", rp, { now: NOW }).needles.inUse.id, bo);
});

test("open events survive a round trip; bad ones are dropped; only needle boxes open", () => {
  const s0 = boxes();
  const s = openBox(s0, s0.boxes[0].id, NOW);
  assert.equal(suppliesRule(JSON.parse(JSON.stringify(s))).events.filter(e => e.type === "open").length, 1);
  assert.equal(suppliesRule({ ...s, events: [{ id: "x1", at: NOW, type: "open", lot: "<bad>" }] }).events.length, 0);
  let p = addBox(s0, { place: "london", item: "bolusPen", count: 5 }, NOW - DAY);
  const pen = suppliesRule(p).boxes.find(b => b.item === "bolusPen").id;
  assert.equal(openBox(p, pen, NOW), null, "pens use Start new pen instead");
  assert.equal(openBox(s0, "nope", NOW), null);
});

test("a move takes spare boxes before the box in use", () => {
  const s0 = boxes();
  const a = s0.boxes[0].id;   // the one expiring first, opened
  let s = openBox(s0, a, NOW - 5 * DAY);
  s = moveStock(s, { from: "london", to: "travel", item: "needles", count: 100 }, NOW - DAY);
  const r = suppliesRule(s), rp = replay(r, [], NOW);
  assert.equal(rp.lots.find(l => l.id === a).left, 100, "the open box stays");
  assert.equal(placeStock(r, "london", rp, { now: NOW }).needles.inUse.id, a);
});
