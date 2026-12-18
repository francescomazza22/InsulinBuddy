import test from "node:test";
import assert from "node:assert/strict";
import {
  suppliesRule, SUPPLIES_DEFAULTS, replay, placeStock, supplyAlerts, needlesPerDay, isInjection, placeAt,
  addBox, moveStock, fixLot, usePen, switchPlace, enableSupplies, packSuggestion, moveLots, suggestPicks, mergeKit,
  addPlace, renamePlace, removePlace, homePlaces, shownPlaces, TRAVEL_ID, fmtDate, penChoices
} from "../../js/supplies.js";
import { makeBasalEntry } from "../../js/history.js";
import { normalizeState } from "../../js/state.js";

const DAY = 86400000, H = 3600000;
const NOW = Date.UTC(2026, 10, 30, 20, 0);
const meal = (ts, mealDose, correctionDose = 0, extra = {}) => ({ id: `m${ts}`, ts, mealType: "lunch", items: [], totalCarbs: 40, mealDose, correctionDose, noInsulin: false, ...extra });
const basal = (ts, units, extra = {}) => ({ ...makeBasalEntry({ units, ts, slot: "pm", now: ts }), ...extra });
const on = (at = NOW - 10 * DAY) => enableSupplies(SUPPLIES_DEFAULTS, at);
// Packing the travel kit: chosen boxes { lot: count } from a place, then used from now
const pack = (s, from, picks, at, h = []) => switchPlace(moveLots(s, { from, to: TRAVEL_ID, picks: Object.entries(picks).map(([lot, count]) => ({ lot, count })) }, replay(suppliesRule(s), h, at), at), TRAVEL_ID, at);
const lotsIn = (s, place, item, at = NOW, h = []) => replay(suppliesRule(s), h, at).lots.filter(l => l.place === place && l.item === item && l.left > 0);
const idOf = (s, item, at = NOW) => lotsIn(s, "london", item, at)[0].id;
const stockOf = (s, place, h, now = NOW) => { const r = suppliesRule(s); return placeStock(r, place, replay(r, h, now), { perDay: needlesPerDay(h, now), now }); };

test("defaults: London, Bologna and the travel kit; odd values are dropped", () => {
  const r = suppliesRule(null);
  assert.equal(r.enabled, false);
  assert.deepEqual(r.places.map(p => p.id), ["london", "bologna", "travel", "borsino"]);
  assert.equal(r.active, "london");
  const bad = suppliesRule({ places: [{ id: "<x>", name: "Bad" }, { id: "a", name: "" }], active: "nowhere",
    boxes: [{ id: "b1", place: "nowhere", item: "needles", count: 10, addedAt: 1 }, { id: "b2", place: "travel", item: "syringes", count: 10, addedAt: 1 },
      { id: "b3", place: "travel", item: "needles", count: 0, addedAt: 1 }, { id: "b4", place: "travel", item: "needles", count: "50", expiry: "2027-13-40", addedAt: 1 }],
    events: [{ id: "e1", at: 5, type: "move", from: "travel", to: "travel", item: "needles", count: 3 }, { id: "e2", at: 5, type: "boom" }] });
  assert.deepEqual(r.places.length, 4);
  assert.deepEqual(bad.places.map(p => p.id), ["home", "travel", "borsino"], "always a home place, the travel kit and My borsino");
  assert.equal(bad.active, "home");
  assert.deepEqual(bad.boxes.map(b => [b.id, b.count, b.expiry]), [["b4", 50, null]], "a bad date is dropped, the box kept");
  assert.equal(bad.events.length, 0);
});

test("the saved state keeps supplies; an old saved copy gets the defaults", () => {
  const defaults = () => ({ settings: { supplies: structuredClone(SUPPLIES_DEFAULTS) }, library: [], recipes: [], history: [] });
  assert.deepEqual(normalizeState({ settings: {} }, defaults).settings.supplies, SUPPLIES_DEFAULTS);
  const mine = addBox(on(), { place: "london", item: "needles", count: 100, expiry: "2028-01-31" }, NOW);
  assert.deepEqual(suppliesRule(normalizeState({ settings: { supplies: mine } }, defaults).settings.supplies), mine);
});

test("an injection is any dose above 0 units; one needle each, never reused", () => {
  assert.equal(isInjection(meal(1, 4)), true);
  assert.equal(isInjection(meal(1, 0, 2)), true, "a correction on its own");
  assert.equal(isInjection(meal(1, 0, 0)), false, "no insulin taken");
  assert.equal(isInjection(meal(1, 3, 0, { noInsulin: true })), false, "a treated low");
  assert.equal(isInjection(basal(1, 12)), true);
  assert.equal(isInjection({ ts: 1, entryType: "activity", mealDose: 0, correctionDose: 0 }), false);
  let s = addBox(on(), { place: "london", item: "needles", count: 100, expiry: "2028-01-31" }, NOW - 5 * DAY);
  const h = [meal(NOW - 6 * DAY, 5), meal(NOW - 4 * DAY, 5, 1), basal(NOW - 4 * DAY + H, 14), meal(NOW - 3 * DAY, 0, 0), meal(NOW - DAY, 2), meal(NOW + H, 3)];
  const st = stockOf(s, "london", h);
  assert.equal(st.needles.left, 97, "3 injections after the box was added; before it, the empty one and the future one don't count");
});

test("needles come out of the box that expires first, then the next", () => {
  let s = on();
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2028-06-30" }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "needles", count: 3, expiry: "2027-03-31" }, NOW - 5 * DAY + 1);
  const h = [1, 2, 3, 4, 5].map(i => meal(NOW - 4 * DAY + i * H, 4));
  const st = stockOf(s, "london", h);
  assert.equal(st.needles.left, 98);
  assert.deepEqual(st.needles.lots.map(l => [l.expiry, l.left]), [["2028-06-30", 98]], "the early box is used up first");
});

test("edits, deletes and undo need no bookkeeping: counts follow the log", () => {
  const s = addBox(on(), { place: "london", item: "needles", count: 50 }, NOW - 5 * DAY);
  const h = [meal(NOW - 2 * DAY, 4), meal(NOW - DAY, 4), meal(NOW - H, 4)];
  assert.equal(stockOf(s, "london", h).needles.left, 47);
  assert.equal(stockOf(s, "london", h.slice(1)).needles.left, 48, "a deleted dose gives its needle back");
  assert.equal(stockOf(s, "london", [...h, { ...h[0], noInsulin: true, id: "x" }]).needles.left, 47, "a treated low doesn't take one");
});

test("each place is its own pot; doses take from the place in use at the time", () => {
  let s = on(NOW - 10 * DAY);
  s = addBox(s, { place: "london", item: "needles", count: 100 }, NOW - 9 * DAY);
  s = addBox(s, { place: "bologna", item: "needles", count: 50 }, NOW - 9 * DAY);
  s = switchPlace(s, "bologna", NOW - 3 * DAY);
  const h = [meal(NOW - 5 * DAY, 4), meal(NOW - 4 * DAY, 4), meal(NOW - 2 * DAY, 4), basal(NOW - DAY, 10)];
  assert.equal(placeAt(suppliesRule(s), NOW - 5 * DAY), "london");
  assert.equal(placeAt(suppliesRule(s), NOW - DAY), "bologna");
  assert.equal(stockOf(s, "london", h).needles.left, 98);
  assert.equal(stockOf(s, "bologna", h).needles.left, 48);
  assert.equal(suppliesRule(s).active, "bologna");
});

test("running out counts the injections that had nothing to take from", () => {
  const s = addBox(on(), { place: "london", item: "needles", count: 2 }, NOW - 5 * DAY);
  const h = [meal(NOW - 4 * DAY, 4), meal(NOW - 3 * DAY, 4), meal(NOW - 2 * DAY, 4), meal(NOW - DAY, 4)];
  const st = stockOf(s, "london", h);
  assert.equal(st.needles.left, 0);
  assert.equal(st.needles.uncovered, 2);
  const a = supplyAlerts(suppliesRule(s), st);
  assert.equal(a[0].key, "needles:out");
  assert.match(a[0].text, /2 injections logged after the last one ran out/);
});

test("needles a day and the low warning", () => {
  const h = [];
  for (let d = 0; d < 10; d++) for (const hr of [8, 13, 19]) h.push(meal(NOW - d * DAY - hr * H, 4));
  for (let d = 0; d < 10; d++) h.push(basal(NOW - d * DAY - 2 * H, 12));
  assert.equal(needlesPerDay(h, NOW), 4);
  assert.equal(needlesPerDay([meal(NOW - 2 * H, 3)], NOW), 1, "a new log is averaged over at least a day");
  assert.equal(needlesPerDay([], NOW), null);
  const s = addBox(on(), { place: "london", item: "needles", count: 30 }, NOW - 2 * DAY);
  const st = stockOf(s, "london", h);
  assert.equal(st.needles.left, 22);
  assert.equal(st.needles.daysLeft, 5.5);
  const a = supplyAlerts(suppliesRule(s), st);
  assert.equal(a.length, 1);
  assert.equal(a[0].head, "Needles running low in London");
  assert.equal(a[0].text, "22 left, about 5.5 days at your recent use.");
});

test("expiry: soon and past are flagged, and a fix throws a box away", () => {
  let s = on();
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2026-12-15" }, NOW - DAY);
  s = addBox(s, { place: "london", item: "bolusPen", count: 5, expiry: "2026-11-20" }, NOW - DAY);
  let st = stockOf(s, "london", []);
  const a = supplyAlerts(suppliesRule(s), st);
  assert.deepEqual(a.map(x => x.key.split(":")[0]), ["exp", "soon"]);
  assert.match(a[0].text, /5 pens expired 20 Nov 2026/);
  assert.match(a[1].text, /100 needles expire 15 Dec 2026 \(in 15 days\)/);
  const lot = st.bolusPen.lots[0].id;
  s = fixLot(s, lot, { count: 0 }, NOW - H);
  st = stockOf(s, "london", []);
  assert.equal(st.bolusPen.left, 0);
  assert.equal(st.expired.length, 0, "nothing left in it, nothing to flag");
  s = fixLot(s, st.needles.lots[0].id, { count: 80, expiry: "2027-12-01" }, NOW - H + 1);
  st = stockOf(s, "london", []);
  assert.deepEqual(st.needles.lots.map(l => [l.left, l.expiry]), [[80, "2027-12-01"]]);
  assert.equal(fixLot(s, "x", { count: -1 }), null);
  assert.equal(fmtDate("2027-03-05"), "5 Mar 2027");
});

test("spare pens: starting a new pen takes one from the place in use, basal by insulin", () => {
  let s = on();
  s = addBox(s, { place: "london", item: "bolusPen", count: 5, expiry: "2027-08-31" }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "basalPen", insulin: "levemir", count: 1 }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "basalPen", insulin: "lantus", count: 5 }, NOW - 5 * DAY);
  s = usePen(s, "bolusPen", null, NOW - 3 * DAY);
  s = usePen(s, "basalPen", "lantus", NOW - 2 * DAY);
  const st = stockOf(s, "london", []);
  assert.equal(st.bolusPen.left, 4);
  assert.deepEqual(st.basalPens.map(b => [b.insulin, b.left]), [["lantus", 4], ["levemir", 1]], "the Lantus pen came from the Lantus box");
  const none = usePen(addBox(on(), { place: "london", item: "bolusPen", count: 1 }, NOW - 5 * DAY), "bolusPen", null, NOW - DAY);
  const st2 = stockOf(usePen(none, "bolusPen", null, NOW - H), "london", []);
  assert.equal(st2.bolusPen.left, 0);
  assert.equal(st2.bolusPen.uncovered, 1);
  assert.equal(usePen(SUPPLIES_DEFAULTS, "bolusPen").events.length, 0, "nothing recorded while tracking is off");
});

test("spare pen warnings respect the pen in use and the basal insulin", () => {
  let s = addBox(on(), { place: "london", item: "basalPen", insulin: "levemir", count: 2 }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "bolusPen", count: 1 }, NOW - 5 * DAY);
  s = usePen(s, "bolusPen", null, NOW - DAY);
  const st = stockOf(s, "london", []);
  const r = suppliesRule(s);
  const name = id => ({ lantus: "Lantus", levemir: "Levemir" })[id] || id;
  let a = supplyAlerts(r, st, { basalInsulin: "lantus", insulinName: name, pens: { bolusPen: { tracking: true, daysLeft: 20 } } });
  assert.deepEqual(a.map(x => x.head), ["No spare Lantus pen in London"], "Levemir spares don't count for Lantus; the bolus pen has 20 days");
  a = supplyAlerts(r, st, { basalInsulin: "levemir", insulinName: name, pens: { bolusPen: { tracking: true, daysLeft: 2 } } });
  assert.deepEqual(a.map(x => [x.head, x.level]), [["No spare bolus pen in London", "bad"]]);
  assert.match(a[0].text, /The one in use has about 2 days left/);
});

test("moving stock: boxes expiring first go, keeping their dates", () => {
  let s = on();
  s = addBox(s, { place: "london", item: "needles", count: 30, expiry: "2027-02-01" }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2028-02-01" }, NOW - 5 * DAY + 1);
  s = moveStock(s, { from: "london", to: "bologna", item: "needles", count: 50 }, NOW - DAY);
  const lon = stockOf(s, "london", []), bol = stockOf(s, "bologna", []);
  assert.equal(lon.needles.left, 80);
  assert.deepEqual(bol.needles.lots.map(l => [l.expiry, l.left]), [["2027-02-01", 30], ["2028-02-01", 20]]);
  assert.equal(moveStock(s, { from: "london", to: "london", item: "needles", count: 5 }), null);
});

test("holiday: pack the travel kit, use it, come back and unpack what's left", () => {
  let s = on(NOW - 20 * DAY);
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2028-01-01" }, NOW - 20 * DAY);
  s = addBox(s, { place: "london", item: "bolusPen", count: 5 }, NOW - 20 * DAY);
  s = addBox(s, { place: "london", item: "basalPen", insulin: "lantus", count: 5 }, NOW - 20 * DAY);
  const sug = packSuggestion({ days: 7, needlesPerDay: 4, pens: { bolusPen: { perDay: 12, capacity: 300 }, basalPen: { perDay: 22, capacity: 300 } } });
  assert.deepEqual(sug, { needles: 56, bolusPen: 1, basalPen: 2, sensors: 1 });
  assert.equal(packSuggestion({ days: 0 }), null);
  s = pack(s, "london", { [idOf(s, "needles")]: 56, [idOf(s, "bolusPen")]: 1, [idOf(s, "basalPen")]: 2 }, NOW - 7 * DAY);
  let r = suppliesRule(s);
  assert.equal(r.active, TRAVEL_ID);
  assert.deepEqual(r.holiday, { since: NOW - 7 * DAY, home: "london" });
  const h = [];
  for (let d = 1; d <= 6; d++) for (const hr of [8, 13, 19, 22]) h.push(meal(NOW - 7 * DAY + d * DAY + hr * H - 30 * H, 3));
  let kit = stockOf(s, TRAVEL_ID, h);
  assert.equal(kit.needles.left, 56 - 24);
  assert.equal(kit.needles.lots[0].expiry, "2028-01-01", "the packed needles keep their box's date");
  assert.equal(stockOf(s, "london", h).needles.left, 44, "nothing taken from London while away");
  s = mergeKit(s, { to: "london" }, NOW - H);
  r = suppliesRule(s);
  assert.equal(r.active, "london");
  assert.equal(r.holiday, null);
  assert.equal(stockOf(s, TRAVEL_ID, h).empty, true);
  const lon = stockOf(s, "london", h);
  assert.equal(lon.needles.left, 44 + 32);
  assert.equal(lon.bolusPen.left, 5);
  assert.deepEqual(lon.basalPens.map(b => [b.insulin, b.left]), [["lantus", 5]]);
  // Going back to Bologna instead, without unpacking
  let t = addBox(on(NOW - 20 * DAY), { place: "london", item: "needles", count: 10 }, NOW - 20 * DAY);
  t = pack(t, "london", { [idOf(t, "needles")]: 4 }, NOW - 5 * DAY);
  t = switchPlace(t, "bologna", NOW - DAY);
  assert.equal(suppliesRule(t).holiday, null);
  assert.equal(suppliesRule(t).active, "bologna");
  assert.equal(stockOf(t, TRAVEL_ID, []).needles.left, 4, "the kit stays packed");
});

test("places: add, rename, remove only when empty and not in use", () => {
  let s = on();
  s = addPlace(s, "Office", NOW);
  assert.deepEqual(shownPlaces(s).map(p => p.name), ["London", "Bologna", "Office", "Travel kit"], "the travel kit stays last");
  assert.equal(addPlace(s, "london"), null, "a name in use");
  assert.equal(addPlace(s, "  "), null);
  const office = shownPlaces(s).find(p => p.name === "Office").id;
  s = renamePlace(s, office, "Work");
  assert.equal(shownPlaces(s)[2].name, "Work");
  assert.equal(removePlace(s, "london"), null, "in use");
  assert.equal(removePlace(s, TRAVEL_ID), null);
  const full = addBox(s, { place: office, item: "needles", count: 5 }, NOW - DAY);
  assert.equal(removePlace(full, office, [], NOW), null, "still holds something");
  // Moved everything out, then removed: London's count still includes what came from there
  const moved = moveStock(full, { from: office, to: "london", item: "needles", count: 5 }, NOW - H);
  const gone = removePlace(moved, office, [], NOW);
  assert.deepEqual(shownPlaces(gone).map(p => p.name), ["London", "Bologna", "Travel kit"]);
  assert.equal(stockOf(gone, "london", []).needles.left, 5);
  assert.deepEqual(homePlaces(gone).map(p => p.id), ["london", "bologna"]);
});

test("leaving and coming back in the same minute as a dose: the needle is counted once", () => {
  let s = addBox(on(NOW - 20 * DAY), { place: "london", item: "needles", count: 100 }, NOW - 20 * DAY);
  s = pack(s, "london", { [idOf(s, "needles")]: 30 }, NOW + 10000);
  const h = [meal(NOW + 30000, 4)];   // logged "now": its time is picked to the minute
  assert.equal(stockOf(s, TRAVEL_ID, h, NOW + 50000).needles.left, 29, "a dose in the minute you leave is a holiday dose");
  s = mergeKit(s, { to: "london" }, NOW + 40000);
  const lon = stockOf(s, "london", h, NOW + 50000), kit = stockOf(s, TRAVEL_ID, h, NOW + 50000);
  assert.equal(lon.needles.left + kit.needles.left, 99);
  assert.equal(kit.needles.left, 0);
});


test("starting a new pen: pick which box it comes from; the box expiring first here is suggested", () => {
  let s = on();
  s = addBox(s, { place: "london", item: "bolusPen", count: 5, expiry: "2026-11-20" }, NOW - 5 * DAY);   // past its date
  s = addBox(s, { place: "london", item: "bolusPen", count: 5, expiry: "2028-01-31" }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "bolusPen", count: 5, expiry: "2026-12-31" }, NOW - 5 * DAY);
  s = addBox(s, { place: "bologna", item: "bolusPen", count: 2, expiry: "2027-03-31" }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "basalPen", insulin: "levemir", count: 5 }, NOW - 5 * DAY);
  let r = suppliesRule(s);
  const ch = penChoices(r, replay(r, [], NOW), "bolusPen", null, NOW);
  assert.deepEqual(ch.map(c => [c.placeName, c.lot.expiry, c.expired, c.suggested]), [
    ["London", "2026-11-20", true, false], ["London", "2026-12-31", false, true], ["London", "2028-01-31", false, false], ["Bologna", "2027-03-31", false, false]
  ], "here first, expiring first; an expired box isn't suggested; basal boxes not offered");
  // Taking the January 2028 box on purpose
  const jan = ch.find(c => c.lot.expiry === "2028-01-31").lot.id;
  s = usePen(s, "bolusPen", null, NOW - H, jan);
  r = suppliesRule(s);
  const lots = replay(r, [], NOW).lots.filter(l => l.item === "bolusPen" && l.place === "london");
  assert.deepEqual(lots.map(l => [l.expiry, l.left]), [["2026-11-20", 5], ["2028-01-31", 4], ["2026-12-31", 5]]);
  // A box from Bologna while in London
  const bol = ch.find(c => c.placeName === "Bologna").lot.id;
  s = usePen(s, "bolusPen", null, NOW - H + 60000, bol);
  assert.equal(stockOf(s, "bologna", []).bolusPen.left, 1);
  // A picked box that is empty by now falls back to the box expiring first here
  s = fixLot(s, bol, { count: 0 }, NOW - H + 120000);
  s = usePen(s, "bolusPen", null, NOW - H + 180000, bol);
  const after = replay(suppliesRule(s), [], NOW).lots.filter(l => l.item === "bolusPen" && l.place === "london");
  assert.deepEqual(after.map(l => [l.expiry, l.left]), [["2026-11-20", 5], ["2028-01-31", 4], ["2026-12-31", 4]], "the expired box is skipped: December's goes");
  assert.equal(penChoices(suppliesRule(s), replay(suppliesRule(s), [], NOW), "basalPen", "lantus", NOW).length, 0, "Levemir boxes aren't offered for Lantus");
});

test("quick − / + on a box: taps in the same minute make one correction", () => {
  let s = addBox(on(), { place: "london", item: "bolusPen", count: 5, expiry: "2027-08-31" }, NOW - DAY);
  const lot = suppliesRule(s).boxes[0].id;
  s = fixLot(s, lot, { count: 4 }, NOW + 1000);
  s = fixLot(s, lot, { count: 3 }, NOW + 5000);
  s = fixLot(s, lot, { count: 4 }, NOW + 9000);
  assert.equal(suppliesRule(s).events.length, 1);
  assert.equal(stockOf(s, "london", [], NOW + 20000).bolusPen.left, 4);
  s = fixLot(s, lot, { count: 6 }, NOW + 61000);   // the next minute: a new correction; a box can hold more than it started with
  assert.equal(suppliesRule(s).events.length, 2);
  const st = stockOf(s, "london", [], NOW + 90000);
  assert.deepEqual([st.bolusPen.left, st.bolusPen.lots[0].count], [6, 6]);
});

test("sensors are a supply: boxes, a new sensor takes one, a warning when none are spare", () => {
  let s = addBox(on(), { place: "london", item: "sensors", count: 2, expiry: "2027-06-30" }, NOW - 5 * DAY);
  s = usePen(s, "sensors", null, NOW - 2 * DAY);
  let st = stockOf(s, "london", []);
  assert.equal(st.sensors.left, 1);
  assert.equal(supplyAlerts(suppliesRule(s), st, { pens: { sensors: { tracking: true, daysLeft: 1.5 } } }).length, 0, "one spare: fine");
  s = usePen(s, "sensors", null, NOW - DAY);
  st = stockOf(s, "london", []);
  const a = supplyAlerts(suppliesRule(s), st, { pens: { sensors: { tracking: true, daysLeft: 0.5 } } });
  assert.deepEqual(a.map(x => [x.head, x.level]), [["No spare sensor in London", "bad"]]);
  assert.match(a[0].text, /less than a day left/);
  assert.equal(supplyAlerts(suppliesRule(s), st, { pens: { sensors: { tracking: true, daysLeft: 9 } } }).length, 0, "the one worn has days to go");
  assert.equal(packSuggestion({ days: 14, sensorDays: 10 }).sensors, 3, "14 days of 10-day sensors, twice: 3");
  assert.equal(penChoices(suppliesRule(addBox(on(), { place: "london", item: "sensors", count: 1 }, NOW - DAY)), replay(suppliesRule(addBox(on(), { place: "london", item: "sensors", count: 1 }, NOW - DAY)), [], NOW), "sensors", null, NOW).length, 1);
});

test("sensor boxes keep their type: Libre 2 and Libre 3 apart", () => {
  let s = addBox(on(), { place: "london", item: "sensors", insulin: "libre2", count: 2 }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "sensors", insulin: "libre3", count: 1 }, NOW - 5 * DAY);
  s = usePen(s, "sensors", "libre3", NOW - DAY);
  const st = stockOf(s, "london", []);
  assert.deepEqual(st.sensorTypes.map(x => [x.type, x.left]), [["libre2", 2], ["libre3", 0]].filter(x => x[1] > 0).concat([]).length ? st.sensorTypes.map(x => [x.type, x.left]) : [], "listed");
  assert.equal(st.sensorTypes.find(x => x.type === "libre2").left, 2, "the Libre 3 sensor didn't come out of the Libre 2 box");
  const a = supplyAlerts(suppliesRule(s), st, { pens: { sensors: { tracking: true, daysLeft: 0.5, type: "libre3", typeName: "Libre 3" } } });
  assert.deepEqual(a.map(x => x.head), ["No spare Libre 3 sensor in London"], "Libre 2 spares don't count for a Libre 3");
});

test("needles kept as boxes: injections don't take one, no days-left warning", () => {
  let s = { ...addBox(on(), { place: "london", item: "needles", count: 100, expiry: "2030-06-30" }, NOW - 5 * DAY), countNeedles: false };
  s = addBox(s, { place: "london", item: "needles", count: 100, expiry: "2031-03-31" }, NOW - 5 * DAY);
  const h = [meal(NOW - 2 * DAY, 4), meal(NOW - DAY, 4), basal(NOW - H, 12)];
  const st = stockOf(s, "london", h);
  assert.equal(suppliesRule(s).countNeedles, false);
  assert.deepEqual([st.needles.left, st.needles.boxes, st.needles.daysLeft], [200, 2, null]);
  assert.equal(supplyAlerts(suppliesRule(s), st).filter(a => a.item === "needles").length, 0);
  assert.equal(suppliesRule({}).countNeedles, true, "on by default");
});

test("switching needle counting back on doesn't take off the injections from before", () => {
  let s = { ...addBox(on(), { place: "london", item: "needles", count: 100 }, NOW - 5 * DAY), countNeedles: false };
  const h = [meal(NOW - 2 * DAY, 4), meal(NOW - DAY, 4), meal(NOW + H, 4)];
  s = { ...suppliesRule(s), countNeedles: true, needlesFrom: NOW };
  assert.equal(stockOf(s, "london", h, NOW + 2 * H).needles.left, 99, "only the dose after switching on");
});

test("another sensor type is a backup: offered after, picked only when the worn type has none", () => {
  let s = addBox(on(), { place: "london", item: "sensors", insulin: "libre3", count: 1, expiry: "2027-03-31" }, NOW - 5 * DAY);
  s = addBox(s, { place: "london", item: "sensors", insulin: "libre2", count: 1, expiry: "2027-01-31" }, NOW - 5 * DAY);
  let r = suppliesRule(s), ch = penChoices(r, replay(r, [], NOW), "sensors", "libre3", NOW);
  assert.deepEqual(ch.map(c => [c.lot.insulin, !!c.backup, c.suggested]), [["libre3", false, true], ["libre2", true, false]], "the Libre 2 expires first but is a backup");
  s = usePen(s, "sensors", "libre3", NOW - DAY, ch[0].lot.id);
  r = suppliesRule(s); ch = penChoices(r, replay(r, [], NOW), "sensors", "libre3", NOW);
  assert.deepEqual(ch.map(c => [c.lot.insulin, c.suggested]), [["libre2", true]], "no Libre 3 left: the backup is picked");
  const a = supplyAlerts(r, stockOf(s, "london", []), { pens: { sensors: { tracking: true, daysLeft: 0.5, type: "libre3", typeName: "Libre 3" } } });
  assert.equal(a[0].level, "warn");
  assert.match(a[0].text, /You have 1 backup sensor of another type/);
});
