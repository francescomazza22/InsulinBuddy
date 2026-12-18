// 2.142.0: the travel kit: you pick which boxes it's packed from, they leave that place, and it's merged into either stash
import test from "node:test";
import assert from "node:assert/strict";
import { suppliesRule, SUPPLIES_DEFAULTS, replay, placeStock, addBox, fixLot, openBox, usePen, switchPlace, enableSupplies, moveLots, suggestPicks, kitRows, amendKit, mergeKit, needlesLeft, takeOpened, ownRates, usageRates, kitDays, openPenDays, isPart, TRAVEL_ID } from "../../js/supplies.js";

const DAY = 86400000, NOW = Date.UTC(2026, 11, 18, 12, 0), IN = NOW - 15 * DAY;
const rp = (s, at = NOW) => replay(suppliesRule(s), [], at);
const lots = (s, place, item, at = NOW) => rp(s, at).lots.filter(l => l.place === place && l.item === item && l.left > 0).map(l => [l.expiry, l.left]).sort();
const lot = (s, place, item, expiry, at = NOW) => rp(s, at).lots.find(l => l.place === place && l.item === item && l.expiry === expiry && l.left > 0).id;
const take = (s, from, to, picks, at = NOW) => moveLots(s, { from, to, picks: picks.map(([l, count]) => ({ lot: l, count })) }, rp(s, at), at);
function stash() {
  let s = { ...enableSupplies(SUPPLIES_DEFAULTS, IN), countNeedles: false };
  const add = (item, count, expiry, insulin = null) => { s = addBox(s, { place: "london", item, count, expiry, insulin }, IN); };
  add("bolusPen", 4, "2026-12-31"); add("bolusPen", 5, "2027-05-31"); add("bolusPen", 12, "2027-08-31");
  add("basalPen", 5, "2027-05-01", "levemir"); add("basalPen", 3, "2027-09-30", "lantus");
  add("needles", 100, "2030-06-30"); add("needles", 100, "2030-08-31");
  add("sensors", 6, null, "libre3"); add("sensors", 1, null, "libre2");
  return s;
}
const pensIn = s => ["london", "bologna", TRAVEL_ID].flatMap(p => lots(s, p, "bolusPen")).reduce((t, l) => t + l[1], 0);

test("the chosen boxes are the ones that leave London, not the ones expiring first", () => {
  assert.equal(take(stash(), "london", TRAVEL_ID, []), null, "nothing picked, nothing moved");
  const a = stash(), b = take(a, "london", TRAVEL_ID, [[lot(a, "london", "bolusPen", "2027-08-31"), 2], [lot(a, "london", "basalPen", "2027-09-30"), 1]]);
  assert.deepEqual(lots(b, TRAVEL_ID, "bolusPen"), [["2027-08-31", 2]]);
  assert.deepEqual(lots(b, "london", "bolusPen"), [["2026-12-31", 4], ["2027-05-31", 5], ["2027-08-31", 10]]);
  assert.deepEqual(lots(b, TRAVEL_ID, "basalPen"), [["2027-09-30", 1]]);
  assert.equal(pensIn(b), pensIn(a), "nothing lost or made up");
  assert.equal(suppliesRule(b).active, "london", "packing ahead doesn't switch to the kit");
});

test("more than a box has, or a box that's somewhere else, is refused", () => {
  const a = stash(), id = lot(a, "london", "bolusPen", "2026-12-31");
  assert.equal(take(a, "london", TRAVEL_ID, [[id, 5]]), null);
  assert.equal(take(a, "bologna", TRAVEL_ID, [[id, 1]]), null);
  assert.equal(take(a, "london", "london", [[id, 1]]), null);
});

test("boxes in the travel kit can be opened, corrected, thrown away and used for a new pen (they couldn't before)", () => {
  let s = stash();
  s = take(s, "london", TRAVEL_ID, [[lot(s, "london", "needles", "2030-06-30"), 100], [lot(s, "london", "bolusPen", "2027-05-31"), 3]]);
  s = switchPlace(s, TRAVEL_ID, NOW);
  const t = NOW + DAY;
  s = openBox(s, lot(s, TRAVEL_ID, "needles", "2030-06-30", t), t, rp(s, t));
  const r = suppliesRule(s);
  assert.ok(placeStock(r, TRAVEL_ID, rp(s, t)).needles.inUse, "the kit's box is in use");
  s = fixLot(s, lot(s, TRAVEL_ID, "bolusPen", "2027-05-31", t), { count: 2 }, t);
  assert.deepEqual(lots(s, TRAVEL_ID, "bolusPen", t), [["2027-05-31", 2]]);
  s = usePen(s, "bolusPen", null, t, lot(s, TRAVEL_ID, "bolusPen", "2027-05-31", t));
  assert.deepEqual(lots(s, TRAVEL_ID, "bolusPen", t), [["2027-05-31", 1]]);
  assert.equal(lots(s, "london", "bolusPen", t).find(l => l[0] === "2027-05-31")[1], 2, "London untouched");
});

test("merged back into London, what's left rejoins the box it came from", () => {
  let s = stash();
  s = switchPlace(take(s, "london", TRAVEL_ID, [[lot(s, "london", "bolusPen", "2027-08-31"), 3]]), TRAVEL_ID, NOW);
  assert.deepEqual(suppliesRule(s).holiday, { since: NOW, home: "london" });
  s = usePen(s, "bolusPen", null, NOW + DAY);
  s = mergeKit(s, { to: "london" }, NOW + 2 * DAY);
  const t = NOW + 3 * DAY;
  assert.equal(suppliesRule(s).active, "london"); assert.equal(suppliesRule(s).holiday, null);
  assert.deepEqual(lots(s, "london", "bolusPen", t), [["2026-12-31", 4], ["2027-05-31", 5], ["2027-08-31", 11]], "12 − 1 used, in one row");
  assert.deepEqual(lots(s, TRAVEL_ID, "bolusPen", t), []);
});

test("merged into Bologna, then packed again from there: dates kept, still changeable after several trips", () => {
  let s = stash(), t = NOW;
  s = switchPlace(take(s, "london", TRAVEL_ID, [[lot(s, "london", "bolusPen", "2027-08-31"), 3]]), TRAVEL_ID, t);
  s = mergeKit(s, { to: "bologna" }, t += DAY);
  assert.equal(suppliesRule(s).active, "bologna");
  assert.deepEqual(lots(s, "bologna", "bolusPen", t), [["2027-08-31", 3]]);
  for (let i = 0; i < 12; i++) {
    s = take(s, "bologna", TRAVEL_ID, [[lot(s, "bologna", "bolusPen", "2027-08-31", t), 2]], t += DAY);
    s = mergeKit(s, { to: "bologna" }, t += DAY);
  }
  assert.deepEqual(lots(s, "bologna", "bolusPen", t), [["2027-08-31", 3]]);
  s = fixLot(s, lot(s, "bologna", "bolusPen", "2027-08-31", t), { count: 1 }, t);
  assert.deepEqual(lots(s, "bologna", "bolusPen", t), [["2027-08-31", 1]]);
  assert.equal(mergeKit(s, { to: TRAVEL_ID }), null);
});

test("the box of needles in use stays in use in the kit, and arrives as a spare where another is in use", () => {
  let s = stash(), id = lot(s, "london", "needles", "2030-06-30");
  s = openBox(s, id, NOW - DAY, rp(s));
  s = take(s, "london", TRAVEL_ID, [[id, 100]]);
  let st = placeStock(suppliesRule(s), TRAVEL_ID, rp(s));
  assert.equal(st.needles.inUse.openedAt, NOW - DAY);
  assert.equal(placeStock(suppliesRule(s), "london", rp(s)).needles.inUse, null);
  const t = NOW + DAY;
  s = openBox(s, lot(s, "london", "needles", "2030-08-31", t), t, rp(s, t));
  s = mergeKit(s, { to: "london" }, t + DAY);
  st = placeStock(suppliesRule(s), "london", rp(s, t + DAY));
  assert.equal(st.needles.inUse.expiry, "2030-08-31"); assert.equal(st.needles.boxes, 1);
});

test("suggested boxes: in date for the whole trip, expiring first; nothing past its date, nor the box in use", () => {
  const all = rp(stash()).lots, pens = all.filter(l => l.item === "bolusPen"), by = p => Object.entries(p).map(([id, n]) => [all.find(l => l.id === id).expiry, n]);
  assert.deepEqual(by(suggestPicks(pens, 2, { until: "2027-01-08", now: NOW })), [["2027-05-31", 2]], "not the pens expiring on 31 December");
  assert.deepEqual(by(suggestPicks(pens, 2, { until: "2026-12-25", now: NOW })), [["2026-12-31", 2]]);
  assert.deepEqual(by(suggestPicks(pens, 18, { until: "2027-01-08", now: NOW })), [["2027-05-31", 5], ["2027-08-31", 12], ["2026-12-31", 1]], "short ones only when the rest isn't enough");
  const n = all.filter(l => l.item === "needles");
  assert.deepEqual(by(suggestPicks(n, 60, { now: NOW, whole: true })), [["2030-06-30", 100]]);
  assert.deepEqual(suggestPicks(n.map(l => ({ ...l, open: true })), 60, { now: NOW, whole: true }), {});
  assert.deepEqual(suggestPicks(pens.map(l => ({ ...l, expiry: "2026-12-01" })), 2, { now: NOW }), {});
});

test("editing a packed kit: more comes out of London, less goes back into the box it came from, in one go", () => {
  let s = stash(), t = NOW;
  s = take(s, "london", TRAVEL_ID, [[lot(s, "london", "bolusPen", "2026-12-31"), 2], [lot(s, "london", "bolusPen", "2027-05-31"), 1], [lot(s, "london", "needles", "2030-06-30"), 100]]);
  s = switchPlace(s, TRAVEL_ID, NOW); t += DAY;
  const rows = kitRows(rp(s, t), "london", { whole: true }), r = (item, e) => rows.find(w => w.item === item && w.expiry === e);
  assert.deepEqual([r("bolusPen", "2026-12-31"), r("bolusPen", "2027-05-31"), r("bolusPen", "2027-08-31"), r("needles", "2030-06-30"), r("needles", "2030-08-31")].map(w => [w.have, w.max]), [[2, 4], [1, 5], [0, 12], [1, 1], [0, 1]]);
  const total = pensIn(s);
  const e = amendKit(s, { home: "london", want: [{ row: r("bolusPen", "2026-12-31"), count: 0 }, { row: r("bolusPen", "2027-05-31"), count: 3 }, { row: r("needles", "2030-06-30"), count: 0 }, { row: r("needles", "2030-08-31"), count: 1 }] }, rp(s, t), t);
  assert.deepEqual(lots(e, TRAVEL_ID, "bolusPen", t), [["2027-05-31", 3]]);
  assert.deepEqual(lots(e, "london", "bolusPen", t), [["2026-12-31", 4], ["2027-05-31", 2], ["2027-08-31", 12]]);
  assert.deepEqual([lots(e, TRAVEL_ID, "needles", t), lots(e, "london", "needles", t)], [[["2030-08-31", 100]], [["2030-06-30", 100]]]);
  assert.equal(lots(e, "london", "bolusPen", t).concat(lots(e, TRAVEL_ID, "bolusPen", t)).reduce((a, l) => a + l[1], 0), total);
  assert.equal(suppliesRule(e).active, TRAVEL_ID, "still using the kit");
  assert.equal(amendKit(s, { home: "london", want: rows.map(row => ({ row, count: row.have })) }, rp(s, t), t), null, "nothing changed");
  assert.equal(amendKit(s, { home: "london", want: [{ row: r("bolusPen", "2027-05-31"), count: 6 }] }, rp(s, t), t), null, "more than there is");
});

const meal = ts => ({ id: `m${ts}`, ts, mealType: "lunch", items: [], totalCarbs: 40, mealDose: 4, correctionDose: 0, noInsulin: false });

test("the opened box goes in the kit with the needles left in it, and stays in use", () => {
  let s = stash(); const id = lot(s, "london", "needles", "2030-06-30"), opened = NOW - 8 * DAY;
  s = openBox(s, id, opened, rp(s));
  const h = Array.from({ length: 40 }, (_, i) => meal(opened + (i + 1) * 4 * 3600000));
  const l = replay(suppliesRule(s), h, NOW).lots.find(x => x.id === id);
  assert.equal(needlesLeft(suppliesRule(s), l, h, NOW), 60, "100 less an injection each since it was opened");
  s = switchPlace(takeOpened(s, { to: TRAVEL_ID, lot: id, count: 55 }, h, NOW), TRAVEL_ID, NOW);
  assert.equal(placeStock(suppliesRule(s), "london", rp(s)).needles.inUse, null);
  const kit = placeStock(suppliesRule(s), TRAVEL_ID, rp(s)).needles.inUse;
  assert.equal(kit.left, 55);
  const later = [...h, meal(NOW + DAY), meal(NOW + DAY + 1)];
  assert.equal(needlesLeft(suppliesRule(s), kit, later, NOW + 2 * DAY), 53, "counted on from the 55 typed");
  assert.equal(takeOpened(stash(), { to: TRAVEL_ID, lot: "nope", count: 5 }, h, NOW), null);
});

test("some needles out of the opened box: the box stays in use in London, and what comes back goes in it", () => {
  let s = stash(); const id = lot(s, "london", "needles", "2030-06-30");
  s = openBox(s, id, NOW - DAY, rp(s));
  s = take(s, "london", TRAVEL_ID, [[id, 30]]);
  const st = placeStock(suppliesRule(s), TRAVEL_ID, rp(s)).needles;
  assert.deepEqual([st.boxes, st.part, st.inUse], [0, 30, null], "not counted as a full box");
  assert.ok(isPart(st.lots[0]));
  assert.equal(placeStock(suppliesRule(s), "london", rp(s)).needles.inUse.left, 70);
  const t = NOW + DAY; s = mergeKit(s, { to: "london" }, t);
  const lon = placeStock(suppliesRule(s), "london", rp(s, t)).needles;
  assert.deepEqual([lon.inUse.left, lon.boxes, lon.part], [100, 1, 0]);
});

test("days the kit lasts: at your own use beside the app's estimate, expiry and the 28 days of an open pen counted", () => {
  const h = []; for (let d = 1; d <= 10; d++) for (let i = 0; i < 4; i++) h.push(meal(NOW - d * DAY + i * 3600000));   // 4 needles, 16u a day
  const pens = { bolus: { capacity: 300, discardDays: 28 }, basal: { capacity: 300, discardDays: 28 } };
  const est = usageRates(h, { now: NOW, pens, sensorDays: 15 });
  const lot1 = (item, left, expiry = null, insulin = null) => ({ id: item + expiry, item, left, expiry, insulin, addedAt: 1 });
  const kit = [lot1("needles", 120), lot1("bolusPen", 2, "2026-12-31"), lot1("bolusPen", 1, "2027-05-31"), lot1("sensors", 2, null, "libre3"), lot1("sensors", 1, null, "libre2")];
  const days = r => Object.fromEntries(kitDays(kit, r, { now: NOW, sensorType: "libre3" }).items.map(i => [i.item, i.days]));
  assert.equal(days(est).needles, 30); assert.equal(days(est).sensors, 30, "the backup sensor isn't counted");
  const own = ownRates(suppliesRule({ ...stash(), use: { needles: "6", bolusUnits: 30 } }), est, pens);
  assert.equal(days(own).needles, 20);
  // 30u a day = 10 days a pen: one in date till 31 Dec plus 4 days of the second, then 10 from the May one
  const b = kitDays(kit, own, { now: NOW }).items.find(i => i.item === "bolusPen");
  assert.equal(b.days, 24); assert.equal(kitDays(kit, own, { now: NOW, sensorType: "libre3" }).first.item, "needles");
  const slow = ownRates(suppliesRule({ ...stash(), use: { bolusUnits: 2 } }), est, pens);
  assert.equal(kitDays([lot1("bolusPen", 1)], slow, { now: NOW }).items[0].days, 28, "an open pen is thrown away after 28 days");
  assert.deepEqual(suppliesRule({ use: { needles: -1, bolusUnits: "x", basalUnits: 0 } }).use, { needles: null, bolusUnits: null, basalUnits: null });
  assert.equal(kitDays([], est).first, null);
});

test("the pen in use counted in the kit: used first, then the spares, never past the days an open pen may be kept", () => {
  const pen = { left: 150, startedAt: NOW - 10 * DAY, discardDays: 28 };
  assert.equal(openPenDays(pen, 25, NOW), 6);
  assert.equal(openPenDays(pen, 5, NOW), 18, "18 of its 28 days left, not 30");
  assert.equal(openPenDays({ ...pen, startedAt: NOW - 30 * DAY }, 25, NOW), 0); assert.equal(openPenDays(pen, null, NOW), null);
  const spare = [{ id: "p", item: "basalPen", left: 2, expiry: null, insulin: "levemir", addedAt: 1 }], rates = { basalPen: 1 / 12 };
  const d = o => kitDays(spare, rates, { now: NOW, basalInsulin: "levemir", ...o }).items[0].days;
  assert.equal(d({}), 24); assert.equal(d({ inUse: { basalPen: 6 } }), 30);
  assert.equal(kitDays([], rates, { now: NOW, inUse: { basalPen: 6 } }).items[0].days, 6, "with no spare left");
  assert.equal(kitDays([{ id: "s", item: "sensors", left: 2, expiry: null, insulin: "libre3", addedAt: 1 }], { sensors: 1 / 15 }, { now: NOW, sensorType: "libre3", inUse: { sensors: 13.2 } }).items[0].days, 43, "the sensor worn, then 2 of 15 days");
  const s = suppliesRule({ ...stash(), usedPens: { bolus: true, basal: "yes" } });
  assert.deepEqual(s.usedPens, { bolus: true, basal: false, sensor: false });
  assert.deepEqual(suppliesRule(mergeKit(s, { to: "london" }, NOW)).usedPens, { bolus: false, basal: false, sensor: false }, "over once the kit is merged");
});
