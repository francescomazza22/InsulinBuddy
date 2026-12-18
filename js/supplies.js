// Supplies (2.91.0): needles and spare pens, kept in places (London, Bologna, the travel kit), every box with its own
// expiry date. Like the pens (js/pens.js), nothing is counted by hand: what is left is worked out every time by replaying
// what happened in time order:
//   - a box was added to a place (`boxes`),
//   - some was moved between places (`events` type "move": packing the travel kit, coming home),
//   - a box was corrected or thrown away (type "fix"),
//   - a new pen was started (type "pen": one spare pen of that kind leaves the place in use),
//   - a box of needles was opened (type "open", 2.126.0): it is in use, and the box that was in use there is finished,
//   - every injection in the log (meal, correction or basal dose above 0 units) uses one new needle from the place that
//     was in use at that moment (`usedFrom`). Needles are never reused.
// Whatever is used comes out of the box that expires first. So editing, deleting or undoing a dose, or a dose logged on
// another device, is always counted right. This never changes a dose and is never sent to Nightscout or Apple Health.

import { penDoseOf } from "./pens.js";

export const SUPPLY_ITEMS = ["needles", "bolusPen", "basalPen", "sensors"];   // 2.95.0: CGM sensors
export const ITEM_NAMES = { needles: "Needles", bolusPen: "Bolus pens", basalPen: "Basal pens", sensors: "Sensors" };
export const TRAVEL_ID = "travel";
export const POUCH_ID = "borsino";       // 2.149.0: My borsino: the pens in use and a few needles, always with you
export const POUCH_SIZE = 10;            // needles to fill it up to, unless set
export const POUCH_LOW = 3;              // this many needles or fewer: time to refill
export const MAX_BOX = 1000;
export const MAX_PLACES = 6;
export const NEEDLE_LOW_DAYS = 7;       // needles for under a week: warn
export const EXPIRY_SOON_DAYS = 30;     // a box expiring within a month: warn
export const TRAVEL_FACTOR = 2;         // packing suggests twice what the trip needs (the usual advice for travel)
export const STASH_DEFAULTS = { months: 3, leadDays: 7 };   // 2.101.0: keep 3 months; a prescription takes about a week
export const MONTH_DAYS = 30.44;
export const NEEDLE_BOX = 100;
export const PEN_BOX = 5;   // 2.128.0: insulin pens come 5 to a box
/** 2.128.0: `left` pens as boxes of PEN_BOX: { full, open } where `open` is the pens in an opened box (0 = none). */
export function penBoxes(left, size = PEN_BOX) {
  const n = Number.isFinite(left) && left > 0 ? Math.floor(left) : 0;
  return { full: Math.floor(n / size), open: n % size };
}
export const SUPPLIES_DEFAULTS = {
  enabled: false,
  countNeedles: true,
  needlesFrom: null,
  places: [{ id: "london", name: "London" }, { id: "bologna", name: "Bologna" }, { id: TRAVEL_ID, name: "Travel kit" }],
  active: "london",
  usedFrom: [],      // [{ at, place }]: from `at`, injections take from `place`
  holiday: null,     // { since, home }: using the travel kit; `home` is the place used before it
  boxes: [],         // [{ id, place, item, insulin, count, expiry, addedAt }]
  events: [],        // [{ id, at, type: "move" | "fix" | "pen", ... }]
  stash: { ...STASH_DEFAULTS },
  use: { needles: null, bolusUnits: null, basalUnits: null },
  usedPens: { bolus: false, basal: false, sensor: false },
  pouch: null        // 2.149.0: { on, size } once My borsino is set up
};

const DAY = 86400000;
// Every change counts from the start of its minute: dose times are picked to the minute, so a dose logged "now" just after
// switching place, packing or adding a box is counted after it. Changes in the same minute keep the order they were made.
const toMinute = at => Math.floor(at / 60000) * 60000;
const SAFE = /^[A-Za-z0-9_.:-]{1,64}$/;
// A box's id; part of a box moved elsewhere is "<move>~<box>" (2.142.0: "~" wasn't allowed, so changes to a moved box were lost)
const LOT = /^[A-Za-z0-9_.:~-]{1,160}$/;
const lotOk = v => typeof v === "string" && LOT.test(v);
const rootOf = id => id.slice(id.lastIndexOf("~") + 1);
const num = v => { const n = typeof v === "string" ? Number(v.trim().replace(",", ".")) : v; return typeof n === "number" && isFinite(n) ? n : NaN; };
const str = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
const isDate = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + "T00:00:00Z"));
// A box's variant, kept in `insulin`: the basal insulin of basal pens (levemir), the type of sensors (libre3, 2.95.0)
const insulinOk = v => typeof v === "string" && /^[a-z0-9-]{1,20}$/.test(v) ? v : null;
export const hasVariant = item => item === "basalPen" || item === "sensors";
const count = v => { const n = num(v); return n >= 0 && n <= MAX_BOX ? Math.round(n) : NaN; };
let idSeq = 0;
export const supplyId = (prefix, at = Date.now()) => `${prefix}-${at}-${(idSeq++ % 1000).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** The supplies setting cleaned up: anything odd is dropped, so nothing strange reaches the counting. */
export function suppliesRule(s) {
  const o = s && typeof s === "object" ? s : {};
  const places = [];
  for (const p of Array.isArray(o.places) ? o.places : SUPPLIES_DEFAULTS.places) {
    if (!p || p.id === POUCH_ID || !SAFE.test(String(p.id)) || places.some(q => q.id === p.id)) continue;
    const name = str(p.name, 30) || (p.id === TRAVEL_ID ? "Travel kit" : "");
    if (name) places.push(p.hidden === true && p.id !== TRAVEL_ID ? { id: String(p.id), name, hidden: true } : { id: String(p.id), name });
  }
  if (!places.some(p => p.id === TRAVEL_ID)) places.push({ id: TRAVEL_ID, name: "Travel kit" });
  if (!places.some(p => p.id !== TRAVEL_ID && !p.hidden)) places.unshift({ id: "home", name: "Home" });
  const has = id => places.some(p => p.id === id);
  const homes = places.filter(p => p.id !== TRAVEL_ID && !p.hidden);
  const active = has(o.active) && !places.find(p => p.id === o.active).hidden ? o.active : homes[0].id;
  const usedFrom = (Array.isArray(o.usedFrom) ? o.usedFrom : [])
    .filter(u => u && num(u.at) > 0 && has(u.place)).map(u => ({ at: num(u.at), place: u.place })).sort((a, b) => a.at - b.at);
  const h = o.holiday && typeof o.holiday === "object" && num(o.holiday.since) > 0 ? o.holiday : null;
  const holiday = h ? { since: num(h.since), home: has(h.home) && h.home !== TRAVEL_ID ? h.home : homes[0].id } : null;
  // My borsino holds needles like a place does, but is never the place in use: it's always with you (2.149.0)
  const po = o.pouch && typeof o.pouch === "object" ? o.pouch : null;
  const pouch = po ? { on: po.on !== false, size: num(po.size) >= 1 && num(po.size) <= 100 ? Math.round(num(po.size)) : POUCH_SIZE } : null;
  if (pouch) places.push({ id: POUCH_ID, name: "My borsino" });
  const boxes = [];
  for (const b of Array.isArray(o.boxes) ? o.boxes : []) {
    if (!b || !SAFE.test(String(b.id)) || !has(b.place) || !SUPPLY_ITEMS.includes(b.item) || !(num(b.addedAt) > 0)) continue;
    const c = count(b.count);
    if (!(c >= 1)) continue;
    boxes.push({ id: String(b.id), place: b.place, item: b.item, insulin: hasVariant(b.item) ? insulinOk(b.insulin) : null,
      count: c, expiry: isDate(b.expiry) ? b.expiry : null, addedAt: num(b.addedAt) });
  }
  const events = [];
  for (const e of Array.isArray(o.events) ? o.events : []) {
    if (!e || !SAFE.test(String(e.id)) || !(num(e.at) > 0)) continue;
    const base = { id: String(e.id), at: num(e.at), type: e.type };
    if (e.type === "move" && has(e.from) && has(e.to) && e.from !== e.to && SUPPLY_ITEMS.includes(e.item) && count(e.count) >= 1)
      events.push({ ...base, from: e.from, to: e.to, item: e.item, insulin: hasVariant(e.item) ? insulinOk(e.insulin) : null, count: count(e.count), ...(e.all === true ? { all: true } : {}), ...(e.all !== true && lotOk(e.lot) ? { lot: e.lot } : {}) });
    else if (e.type === "fix" && lotOk(e.lot) && (count(e.count) >= 0 || isDate(e.expiry)))
      events.push({ ...base, lot: e.lot, ...(count(e.count) >= 0 ? { count: count(e.count) } : {}), ...(isDate(e.expiry) ? { expiry: e.expiry } : {}) });
    else if (e.type === "pen" && (e.item === "bolusPen" || e.item === "basalPen" || e.item === "sensors") && has(e.place))   // "pen": one taken to start using (a sensor too)
      events.push({ ...base, place: e.place, item: e.item, insulin: hasVariant(e.item) ? insulinOk(e.insulin) : null, ...(lotOk(e.lot) && e.lot !== "undefined" ? { lot: e.lot } : {}) });
    else if (e.type === "count" && pouch && count(e.count) >= 0)   // 2.149.0: the needles counted in My borsino
      events.push({ ...base, count: count(e.count) });
    else if (e.type === "open" && lotOk(e.lot))   // 2.126.0: a box of needles opened
      events.push({ ...base, lot: e.lot });
  }
  // countNeedles (2.97.0): false keeps needles as whole boxes; injections don't take one each
  // needlesFrom: when counting was last switched back on; injections before it aren't counted
  // stash (2.101.0): how many months of everything to keep, and how many days a prescription takes to arrive
  const st = o.stash && typeof o.stash === "object" ? o.stash : {};
  const months = num(st.months), lead = num(st.leadDays);
  const stash = { months: months >= 1 && months <= 12 ? Math.round(months) : STASH_DEFAULTS.months, leadDays: lead >= 0 && lead <= 60 ? Math.round(lead) : STASH_DEFAULTS.leadDays };
  // use (2.146.0): what you say you use a day, to see how long the travel kit lasts; null = the app's estimate from the log
  const u = o.use && typeof o.use === "object" ? o.use : {};
  const own = (v, max) => { const n = num(v); return n > 0 && n <= max ? Math.round(n * 10) / 10 : null; };
  const use = { needles: own(u.needles, 50), bolusUnits: own(u.bolusUnits, 300), basalUnits: own(u.basalUnits, 300) };
  const up = o.usedPens && typeof o.usedPens === "object" ? o.usedPens : {};   // 2.147.0: the pens in use counted in the travel kit
  const usedPens = { bolus: up.bolus === true, basal: up.basal === true, sensor: up.sensor === true };   // sensor: 2.148.0, the one worn
  return { enabled: o.enabled === true, countNeedles: o.countNeedles !== false, needlesFrom: num(o.needlesFrom) > 0 ? num(o.needlesFrom) : null, places, active, usedFrom, holiday, boxes, events, stash, use, usedPens, pouch };
}

/** Home places (everything but the travel kit). */
export const homePlaces = s => suppliesRule(s).places.filter(p => p.id !== TRAVEL_ID && p.id !== POUCH_ID && !p.hidden);
/** Places shown in lists (a removed place is kept, hidden, so the record of what moved where still adds up). */
export const shownPlaces = s => suppliesRule(s).places.filter(p => p.id !== POUCH_ID && !p.hidden);
export const placeName = (s, id) => { const p = suppliesRule(s).places.find(q => q.id === id); return p ? p.name : ""; };

/** The place injections were taken from at `ts`: the last switch at or before it (before the first one, the first place). */
export function placeAt(rule, ts) {
  const r = rule;
  let place = r.usedFrom.length ? r.usedFrom[0].place : r.active;
  for (const u of r.usedFrom) { if (u.at <= ts) place = u.place; else break; }
  return place;
}

/** An injection in the log: any meal, correction or basal dose above 0 units uses one needle. */
export const isInjection = e => !!e && typeof e.ts === "number" && (penDoseOf(e, "bolus") > 0 || penDoseOf(e, "basal") > 0);

// Which lots fit a request: needles any; pens of that kind; a basal pen of a named insulin takes a lot of that insulin
// first, then one with no insulin set (a plain "basal pen" box). A request with no insulin takes any basal pen.
function fits(lot, item, insulin, strict = false) {
  if (lot.item !== item || lot.left <= 0) return false;
  if (!hasVariant(item) || !insulin) return true;
  return strict ? lot.insulin === insulin : (lot.insulin === insulin || lot.insulin == null);
}
// Lots in the order they should be used: the one expiring first (no expiry last), then the oldest
const fefo = (a, b) => (a.expiry || "9999") < (b.expiry || "9999") ? -1 : (a.expiry || "9999") > (b.expiry || "9999") ? 1 : a.addedAt - b.addedAt || (a.id < b.id ? -1 : 1);
// `openFirst`: an injection takes from the box in use first; a move takes it last (2.126.0)
function take(lots, place, item, insulin, n, openFirst = false) {
  const out = [];
  let need = n;
  const byOpen = (a, b) => (openFirst ? (b.open ? 1 : 0) - (a.open ? 1 : 0) : (a.open ? 1 : 0) - (b.open ? 1 : 0)) || fefo(a, b);
  for (const strict of hasVariant(item) && insulin ? [true, false] : [false]) {
    const pool = lots.filter(l => l.place === place && fits(l, item, insulin, strict)).sort(byOpen);
    for (const l of pool) {
      if (need <= 0) break;
      const k = Math.min(l.left, need);
      l.left -= k; need -= k;
      out.push([l, k]);
    }
  }
  return { took: out, short: need };
}

// Something moved: `k` from `src` reaches e.to. Part of the same box already there (what stayed behind when the travel kit
// was packed) takes it back, so it's one box again; else it's a box of its own there, keeping its date. The box of needles
// in use stays in use when it's moved whole, unless the place has one in use already (2.142.0).
function arrive(lots, e, src, k) {
  const root = rootOf(src.id), open = !!src.open && src.left === 0 && e.to !== POUCH_ID;
  const size = src.of || src.count, part = src.item === "needles" && !open && k < size;   // 2.146.0: needles out of an opened box of `size`
  if (!src.open) {
    const home = lots.find(l => l !== src && l.place === e.to && l.item === src.item && l.insulin === src.insulin && l.expiry === src.expiry && (!l.open || part) && !l.finishedAt && rootOf(l.id) === root);
    if (home) { home.left += k; home.count = Math.max(home.count, home.left); return; }
  }
  const taken = open && lots.some(l => l.place === e.to && l.item === "needles" && l.open && l.left > 0);
  let id = `${e.id}~${root}`;
  for (let i = 2; lots.some(l => l.id === id); i++) id = `${e.id}.${i}~${root}`;
  lots.push({ id, place: e.to, item: src.item, insulin: src.insulin, expiry: src.expiry, count: open ? src.count : k, left: k, addedAt: e.at, movedFrom: e.from,
    ...(part ? { of: size } : {}), ...(open && !taken ? { open: true, openedAt: src.openedAt } : {}) });
}

/**
 * Replays everything up to `now`. Returns { lots, uncovered, injections } where `lots` are every box (and every part of a
 * box moved somewhere else) with { id, place, item, insulin, expiry, count, left, addedAt }, `uncovered` counts per place
 * the injections (and new pens) that had nothing left to take from, and `injections` lists the injections counted.
 */
export function replay(rule, history, now = Date.now()) {
  const r = rule;
  const lots = [];
  const steps = [];
  for (const b of r.boxes) if (b.addedAt <= now) steps.push({ at: b.addedAt, order: 0, box: b });
  for (const e of r.events) if (e.at <= now) steps.push({ at: e.at, order: 1, ev: e });
  // Needles are only counted in a place once it has had stock (doses from before you started tracking are left alone)
  const from = steps.length ? Math.min(...steps.map(x => x.at)) : Infinity;   // nothing to take from before the first box
  for (const e of history || []) if (e && e.ts >= from && e.ts <= now && isInjection(e)) steps.push({ at: e.ts, order: 2, inj: e });
  steps.sort((a, b) => a.at - b.at || a.order - b.order);
  const uncovered = {}, started = new Set(), injections = [];
  const miss = (place, item, n) => { uncovered[place] = uncovered[place] || { needles: 0, bolusPen: 0, basalPen: 0, sensors: 0 }; uncovered[place][item] += n; };
  for (const st of steps) {
    if (st.box) {
      const b = st.box;
      lots.push({ ...b, left: b.count });
      started.add(`${b.place}|${b.item}`);
    } else if (st.ev) {
      const e = st.ev;
      if (e.type === "move") {
        // `all`: everything of that item there at that moment (unpacking the travel kit)
        const n = e.all ? lots.filter(l => l.place === e.from && l.item === e.item).reduce((t, l) => t + l.left, 0) : e.count;
        // 2.142.0: `lot` is the very box it came from; otherwise the box expiring first
        const picked = e.lot ? lots.find(l => l.id === e.lot && l.place === e.from && l.item === e.item) : null;
        let took;
        if (e.lot) { const k = picked ? Math.min(picked.left, n) : 0; took = k ? [[picked, k]] : []; if (k) picked.left -= k; }
        else took = take(lots, e.from, e.item, e.all ? null : e.insulin, n).took;
        for (const [src, k] of took) arrive(lots, e, src, k);
        if (took.length) started.add(`${e.to}|${e.item}`);
      } else if (e.type === "count") {
        for (const l of lots) if (l.place === POUCH_ID) l.left = 0;
        if (e.count > 0) lots.push({ id: e.id, place: POUCH_ID, item: "needles", insulin: null, expiry: null, count: e.count, left: e.count, addedAt: e.at });
      } else if (e.type === "open") {
        // 2.126.0: this box is in use now; the one in use in the same place is finished
        const l = lots.find(x => x.id === e.lot && x.item === "needles" && x.left > 0);
        if (!l || l.open) continue;
        for (const x of lots) if (x.open && x.item === "needles" && x.place === l.place && x.left > 0) { x.left = 0; x.finishedAt = e.at; }
        l.open = true; l.openedAt = e.at;
      } else if (e.type === "fix") {
        const l = lots.find(x => x.id === e.lot);
        if (!l) continue;
        if (e.count != null) { l.left = e.count; l.count = Math.max(l.count, e.count); l.fixed = true; }
        if (e.expiry) l.expiry = e.expiry;
      } else if (e.type === "pen") {
        // 2.92.0: the pen came from the box you picked (any place), if it still has one; else the box expiring first here
        const picked = e.lot && lots.find(x => x.id === e.lot && x.item === e.item && x.left > 0);
        if (picked) { picked.left -= 1; continue; }
        if (!started.has(`${e.place}|${e.item}`)) continue;
        // A pen is never taken from a box past its date while an in-date one is there
        const fresh = [true, false].map(strict => lots.filter(l => l.place === e.place && fits(l, e.item, e.insulin, strict) && !(l.expiry && daysTo(l.expiry, e.at) < 0)).sort(fefo)[0]);
        const pickNext = hasVariant(e.item) && e.insulin ? fresh[0] || fresh[1] : fresh[1];
        if (pickNext) { pickNext.left -= 1; continue; }
        const { short } = take(lots, e.place, e.item, e.insulin, 1);
        if (short) miss(e.place, e.item, short);
      }
    } else {
      // 2.149.0: an injection uses a needle from My borsino while it has one, wherever you are
      const mine = lots.filter(l => l.place === POUCH_ID && l.left > 0).sort(fefo)[0];
      if (mine) { mine.left -= 1; injections.push({ ts: st.at, place: POUCH_ID }); continue; }
      const place = placeAt(r, st.at);
      if (!r.countNeedles || (r.needlesFrom && st.at < r.needlesFrom) || !started.has(`${place}|needles`)) continue;
      injections.push({ ts: st.at, place });
      const { short } = take(lots, place, "needles", null, 1, true);
      if (short) miss(place, "needles", short);
    }
  }
  return { lots, uncovered, injections };
}

/** Needles used a day over the last 7 days of the log (whichever place they came from); null with nothing to go on. */
export function needlesPerDay(history, now = Date.now()) {
  const week = (history || []).filter(e => isInjection(e) && e.ts <= now && e.ts > now - 7 * DAY);
  if (!week.length) return null;
  const older = (history || []).some(e => isInjection(e) && e.ts <= now - 7 * DAY);
  const first = Math.min(...week.map(e => e.ts));
  const days = older ? 7 : Math.max(1, Math.min(7, Math.ceil((now - first) / DAY)));
  return Math.round((week.length / days) * 100) / 100;
}

// Whole calendar days from today to the expiry date (0 = expires today, -1 = expired yesterday), in local time
function groupVariant(lots) { const g = {}; for (const l of lots) (g[l.insulin || ""] = g[l.insulin || ""] || []).push(l); return Object.keys(g).sort().map(k => [k, g[k]]); }
const daysTo = (iso, now) => { const t = new Date(now); const today = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime(); const [y, m, d] = iso.split("-").map(Number); return Math.round((new Date(y, m - 1, d).getTime() - today) / DAY); };

/**
 * What a place holds: { place, name, needles: { left, uncovered, daysLeft, lots }, bolusPen: { left, uncovered, lots },
 * basalPens: [{ insulin, left, lots }] (one per insulin), basalPen: { left, uncovered }, expiring: [lots expiring within
 * EXPIRY_SOON_DAYS], expired: [lots past their date with something left], empty: nothing at all }.
 */
export function placeStock(rule, place, rp, { perDay = null, now = Date.now() } = {}) {
  const mine = rp.lots.filter(l => l.place === place);
  const live = mine.filter(l => l.left > 0).sort(fefo);
  const sum = ls => ls.reduce((t, l) => t + l.left, 0);
  const u = rp.uncovered[place] || { needles: 0, bolusPen: 0, basalPen: 0, sensors: 0 };
  const of = item => live.filter(l => l.item === item);
  const needleLeft = sum(of("needles"));
  const inUse = of("needles").find(l => l.open) || null;   // 2.126.0: the box of needles opened, apart from the spares
  const spareNeedles = of("needles").filter(l => !l.open);
  const basal = {};
  for (const l of of("basalPen")) { const k = l.insulin || ""; (basal[k] = basal[k] || []).push(l); }
  const withDays = live.map(l => ({ ...l, daysToExpiry: l.expiry ? daysTo(l.expiry, now) : null }));
  return {
    place, name: (rule.places.find(p => p.id === place) || {}).name || "",
    needles: { left: needleLeft, uncovered: u.needles, lots: spareNeedles, inUse, stocked: mine.some(l => l.item === "needles"),
      daysLeft: rule.countNeedles !== false && perDay > 0 ? Math.floor((needleLeft / perDay) * 10) / 10 : null,
      boxes: spareNeedles.filter(l => !isPart(l)).length, part: spareNeedles.filter(isPart).reduce((t, l) => t + l.left, 0) },   // part (2.146.0): needles in opened boxes
    bolusPen: { left: sum(of("bolusPen")), uncovered: u.bolusPen, lots: of("bolusPen"), stocked: mine.some(l => l.item === "bolusPen") },
    sensors: { left: sum(of("sensors")), uncovered: u.sensors, lots: of("sensors"), stocked: mine.some(l => l.item === "sensors") },
    basalPen: { left: sum(of("basalPen")), uncovered: u.basalPen, stocked: mine.some(l => l.item === "basalPen") },
    basalPens: Object.keys(basal).sort().map(k => ({ insulin: k || null, left: sum(basal[k]), lots: basal[k] })),
    sensorTypes: groupVariant(of("sensors")).map(([k, ls]) => ({ type: k || null, left: sum(ls), lots: ls })),   // 2.95.0: Libre 2 / Libre 3 apart
    expired: withDays.filter(l => l.daysToExpiry != null && l.daysToExpiry < 0),
    expiring: withDays.filter(l => l.daysToExpiry != null && l.daysToExpiry >= 0 && l.daysToExpiry <= EXPIRY_SOON_DAYS),
    empty: !live.length
  };
}

/** What is worth a warning in the place in use: [{ key, level: "warn" | "bad", head, text, item }]. `pens` says for each pen
 *  kind whether it is tracked and how many days it has left ({ bolusPen: { tracking, daysLeft } }). */
export function supplyAlerts(rule, stock, { pens = {}, basalInsulin = null, insulinName = id => id || "" } = {}) {
  const out = [];
  const n = stock.needles;
  if (n.stocked) {
    if (n.left <= 0) out.push({ key: `needles:out`, level: "bad", item: "needles", head: `No needles left in ${stock.name}`, text: n.uncovered ? `${n.uncovered} ${n.uncovered === 1 ? "injection" : "injections"} logged after the last one ran out. Add a box.` : "Add a box when you open a new one." });
    else if (n.daysLeft != null && n.daysLeft < NEEDLE_LOW_DAYS) out.push({ key: `needles:low`, level: "warn", item: "needles", head: `Needles running low in ${stock.name}`, text: `${n.left} left, ${dayText(n.daysLeft)} at your recent use.` });
  }
  for (const item of ["bolusPen", "basalPen"]) {
    const s = stock[item];
    if (!s.stocked) continue;
    const pen = pens[item] || {};
    let left = s.left;
    if (item === "basalPen" && basalInsulin) left = stock.basalPens.filter(b => b.insulin === basalInsulin || b.insulin == null).reduce((t, b) => t + b.left, 0);
    if (left > 0) continue;
    if (pen.tracking && pen.daysLeft != null && pen.daysLeft >= NEEDLE_LOW_DAYS) continue;   // the pen in use still has a while to go
    const what = item === "basalPen" && basalInsulin ? `${insulinName(basalInsulin)} pen` : item === "bolusPen" ? "bolus pen" : "basal pen";
    out.push({ key: `${item}:none:${basalInsulin || ""}`, level: pen.tracking && pen.daysLeft != null && pen.daysLeft < 3 ? "bad" : "warn", item,
      head: `No spare ${what} in ${stock.name}`,
      text: pen.tracking && pen.daysLeft != null ? `The one in use has ${dayText(pen.daysLeft)} left.` : "Add a box when you get more." });
  }
  // 2.95.0: no spare sensor while the one being worn has under 3 days left (or isn't tracked)
  const sn = stock.sensors, cur = pens.sensors || {};
  // a sensor of the type worn (or a box with no type set) counts as spare
  const snLeft = sn && cur.type ? stock.sensorTypes.filter(x => x.type === cur.type || x.type == null).reduce((t, x) => t + x.left, 0) : sn ? sn.left : 0;
  if (sn && sn.stocked && snLeft <= 0 && !(cur.tracking && cur.daysLeft != null && cur.daysLeft >= 3)) {
    const backups = cur.type ? stock.sensorTypes.filter(x => x.type && x.type !== cur.type).reduce((t, x) => t + x.left, 0) : 0;   // 2.98.0
    out.push({ key: `sensors:none:${cur.type || ""}`, level: backups ? "warn" : cur.tracking && cur.daysLeft != null && cur.daysLeft < 1 ? "bad" : "warn", item: "sensors",
      head: `No spare ${cur.typeName ? `${cur.typeName} ` : ""}sensor in ${stock.name}`,
      text: `${cur.tracking && cur.daysLeft != null ? `The one you're wearing has ${dayText(cur.daysLeft)} left.` : "Add a box when you get more."}${backups ? ` You have ${backups} backup ${backups === 1 ? "sensor" : "sensors"} of another type.` : ""}` });
  }
  for (const l of stock.expired) out.push({ key: `exp:${l.id}`, level: "bad", item: l.item, lot: l.id, head: `${lotName(l, insulinName)} past expiry in ${stock.name}`, text: `${l.left} ${unitWord(l.item, l.left)} expired ${fmtDate(l.expiry)}. Throw them away.` });
  for (const l of stock.expiring) out.push({ key: `soon:${l.id}`, level: "warn", item: l.item, lot: l.id, head: `${lotName(l, insulinName)} expiring soon in ${stock.name}`, text: `${l.left} ${unitWord(l.item, l.left)} expire ${fmtDate(l.expiry)}${l.daysToExpiry === 0 ? " (today)" : ` (in ${l.daysToExpiry} ${l.daysToExpiry === 1 ? "day" : "days"})`}. They're used first.` });
  return out;
}

export function dayText(d) { return d < 1 ? "less than a day" : `about ${d >= 10 ? Math.round(d) : Math.round(d * 10) / 10} ${d === 1 ? "day" : "days"}`; }
export const unitWord = (item, n) => item === "needles" ? (n === 1 ? "needle" : "needles") : item === "sensors" ? (n === 1 ? "sensor" : "sensors") : (n === 1 ? "pen" : "pens");
export function lotName(l, insulinName = id => id || "") {
  if (l.item === "needles") return "Needles";
  if (l.item === "bolusPen") return "Bolus pens";
  if (l.item === "sensors") return l.insulin ? `${insulinName(l.insulin)} sensors` : "Sensors";
  return l.insulin ? `${insulinName(l.insulin)} pens` : "Basal pens";
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtDate(iso) { if (!isDate(iso)) return ""; const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; }

// ---- Changes (each returns a new cleaned setting; nothing is changed in place) ----

/** Adding a box to a place now. Returns null if it isn't a box (count 1–1000; expiry a date or empty). */
export function addBox(s, { place, item, insulin = null, count: c, expiry = null }, at = Date.now()) {
  at = toMinute(at);
  const r = suppliesRule(s);
  const n = count(c);
  if (!r.places.some(p => p.id === place) || !SUPPLY_ITEMS.includes(item) || !(n >= 1) || (expiry && !isDate(expiry))) return null;
  return suppliesRule({ ...r, boxes: [...r.boxes, { id: supplyId("b", at), place, item, insulin: hasVariant(item) ? insulin : null, count: n, expiry: expiry || null, addedAt: at }] });
}
/** Moving `count` of an item from one place to another now (the boxes expiring first go). */
export function moveStock(s, { from, to, item, insulin = null, count: c }, at = Date.now()) {
  at = toMinute(at);
  const r = suppliesRule(s);
  const n = count(c);
  if (!(n >= 1) || from === to) return null;
  return suppliesRule({ ...r, events: [...r.events, { id: supplyId("m", at), at, type: "move", from, to, item, insulin, count: n }] });
}
/** 2.142.0: moving chosen boxes: `picks` [{ lot, count }] from one place to another now. Null when there's nothing to move
 *  or a pick asks for more than its box has there (nothing is moved then). */
export function moveLots(s, { from, to, picks = [] }, rp, at = Date.now()) {
  at = toMinute(at);
  const r = suppliesRule(s);
  if (from === to || !r.places.some(p => p.id === from) || !r.places.some(p => p.id === to)) return null;
  const evs = [];
  for (const p of picks) {
    const n = count(p.count), l = rp.lots.find(x => x.id === p.lot);
    if (n === 0) continue;
    if (!(n >= 1) || !l || l.place !== from || n > l.left || evs.some(e => e.lot === l.id)) return null;
    evs.push({ id: supplyId("m", at), at, type: "move", from, to, item: l.item, insulin: l.insulin, count: n, lot: l.id });
  }
  return evs.length ? suppliesRule({ ...r, events: [...r.events, ...evs] }) : null;
}
/** 2.146.0: an opened box of needles: fewer in it than it came with. */
export const isPart = l => l.item === "needles" && l.left < (l.of || l.count);
/** 2.146.0: about how many needles are left in a box. Kept as whole boxes, nothing is taken off a box in use, so this takes
 *  one off for every injection logged in its place since it was opened, brought there or last corrected. */
export function needlesLeft(rule, lot, history, now = Date.now()) {
  if (!lot.open || rule.countNeedles) return lot.left;
  const since = Math.max(lot.openedAt || 0, lot.addedAt || 0, ...rule.events.filter(e => e.type === "fix" && e.lot === lot.id && e.count != null && e.at <= now).map(e => e.at));
  const used = (history || []).filter(e => isInjection(e) && e.ts >= since && e.ts <= now && placeAt(rule, e.ts) === lot.place).length;
  // Needles used out of My borsino had already left the box when it was filled (2.149.0)
  const pouch = rule.pouch && used ? replay(rule, history, now).injections.filter(i => i.place === POUCH_ID && i.ts >= since && placeAt(rule, i.ts) === lot.place).length : 0;
  return Math.max(0, lot.left - used + pouch);
}
/** 2.149.0: needles in My borsino; null when it isn't set up. */
export const pouchLeft = (rule, rp) => rule.pouch && rule.pouch.on ? rp.lots.filter(l => l.place === POUCH_ID && l.left > 0).reduce((t, l) => t + l.left, 0) : null;
/** The needles in My borsino as counted now (setting it up, or putting the number right). Nothing leaves a box. Doses already
 *  logged in this same minute are replayed after the count, so their needles are added back: the number typed is what's left. */
export function setPouch(s, { count: c, size = null }, history = [], at = Date.now()) {
  const now = at;
  at = toMinute(at);
  const logged = (history || []).filter(e => isInjection(e) && e.ts >= at && e.ts <= now).length;
  const n = count(c), r0 = suppliesRule(s), z = size == null ? (r0.pouch ? r0.pouch.size : POUCH_SIZE) : num(size);
  if (!(n >= 0 && n <= 100) || !(z >= 1 && z <= 100)) return null;
  const r = suppliesRule({ ...r0, pouch: { on: true, size: z } });
  return suppliesRule({ ...r, events: [...r.events, { id: supplyId("c", at), at, type: "count", count: n + logged }] });
}
/** Where `n` needles for My borsino would come from in `from`: { takes: [{ lot, count, opens }], short }. The box in use
 *  first; when that runs out (needles kept as boxes) the next one is opened. Never a box past its date. */
export function pouchPlan(rule, rp, history, { from, n }, now = Date.now()) {
  let need = count(n);
  const takes = [];
  if (!(need >= 1)) return { takes, short: 0 };
  const lots = rp.lots.filter(l => l.place === from && l.item === "needles" && l.left > 0 && (l.open || !(l.expiry && daysTo(l.expiry, now) < 0)))
    .sort((a, b) => (b.open ? 1 : 0) - (a.open ? 1 : 0) || (isPart(b) ? 1 : 0) - (isPart(a) ? 1 : 0) || fefo(a, b));
  for (const l of lots) {
    if (need <= 0) break;
    const k = Math.min(need, needlesLeft(rule, l, history, now));
    if (k < 1) continue;
    takes.push({ lot: l, count: k, opens: !rule.countNeedles && !l.open });
    need -= k;
  }
  return { takes, short: need };
}
/** Putting `n` needles into My borsino from a place. Null when the place hasn't that many. */
export function fillPouch(s, { from, n }, history, at = Date.now()) {
  let next = suppliesRule(s);
  if (!next.pouch) next = suppliesRule({ ...next, pouch: { on: true } });
  const plan = pouchPlan(next, replay(next, history, at), history, { from, n }, at);
  if (!plan.takes.length || plan.short > 0) return null;
  for (const t of plan.takes) {
    if (t.opens) next = openBox(next, t.lot.id, at, replay(next, history, at));
    next = next && moveLots(next, { from, to: POUCH_ID, picks: [{ lot: t.lot.id, count: t.count }] }, replay(next, history, at), at);
    if (!next) return null;
  }
  return next;
}
/** Not using My borsino any more: what's in it goes back to the place in use. */
export function stopPouch(s, at = Date.now()) {
  at = toMinute(at);
  const r = suppliesRule(s);
  if (!r.pouch) return r;
  return suppliesRule({ ...r, pouch: { ...r.pouch, on: false }, events: [...r.events, { id: supplyId("m", at), at, type: "move", from: POUCH_ID, to: r.active, item: "needles", insulin: null, count: 1, all: true }] });
}
/** 2.146.0: taking the opened box itself, with `count` needles left in it, to another place (it stays in use there). */
export function takeOpened(s, { to, lot, count: c }, history, at = Date.now()) {
  const n = count(c), rp = replay(suppliesRule(s), history, at), l = rp.lots.find(x => x.id === lot);
  if (!(n >= 1) || !l || l.item !== "needles" || n > l.left) return null;
  const next = n === l.left ? s : fixLot(s, lot, { count: n }, at);
  return moveLots(next, { from: l.place, to, picks: [{ lot, count: n }] }, replay(suppliesRule(next), history, at), at);
}
/** Correcting what is left in a box (0 throws it away) and/or its expiry date. */
export function fixLot(s, lot, { count: c = null, expiry = null } = {}, at = Date.now()) {
  at = toMinute(at);
  const r = suppliesRule(s);
  const ev = { id: supplyId("f", at), at, type: "fix", lot };
  if (c != null) { const n = count(c); if (!(n >= 0)) return null; ev.count = n; }
  if (expiry != null) { if (!isDate(expiry)) return null; ev.expiry = expiry; }
  if (ev.count == null && ev.expiry == null) return null;
  // 2.94.0: tapping − / + several times in the same minute makes one correction, not one per tap
  const last = r.events[r.events.length - 1];
  if (last && last.type === "fix" && last.lot === lot && last.at === at) {
    const merged = { ...last, ...(ev.count != null ? { count: ev.count } : {}), ...(ev.expiry ? { expiry: ev.expiry } : {}) };
    return suppliesRule({ ...r, events: [...r.events.slice(0, -1), merged] });
  }
  return suppliesRule({ ...r, events: [...r.events, ev] });
}
/** 2.126.0: a box of needles was opened (any place): it is in use, and the box in use there before is finished.
 *  Null for anything but a box of needles. */
export function openBox(s, lot, at = Date.now(), rp = null) {
  at = toMinute(at);
  const r = suppliesRule(s);
  const lots = (rp || replay(r, [], at)).lots;
  const l = lots.find(x => x.id === lot);
  if (!l || l.item !== "needles" || !(l.left > 0)) return null;
  return suppliesRule({ ...r, events: [...r.events, { id: supplyId("o", at), at, type: "open", lot }] });
}
/** A new pen was started: one spare of that kind leaves the place in use. */
export function usePen(s, item, insulin = null, at = Date.now(), lot = null) {
  at = toMinute(at);
  const r = suppliesRule(s);
  if (!r.enabled) return r;
  return suppliesRule({ ...r, events: [...r.events, { id: supplyId("p", at), at, type: "pen", place: placeAt(r, at), item, insulin, ...(lot ? { lot } : {}) }] });
}

/**
 * 2.92.0: the boxes a new pen could come from, for the "Start a new pen" sheet: [{ lot, place, placeName, here, expired,
 * daysToExpiry, suggested }]. The place you're in first, then the others; within each, the box expiring first first. A basal
 * pen of a named insulin offers boxes of that insulin and boxes with no insulin set. `suggested` is the first box here that
 * isn't past its date (else the first anywhere).
 */
export function penChoices(rule, rp, item, insulin = null, now = Date.now()) {
  const r = rule;
  const ok = l => l.item === item && l.left > 0 && (!hasVariant(item) || !insulin || l.insulin === insulin || l.insulin == null);
  const order = [r.active, ...r.places.map(p => p.id).filter(id => id !== r.active)];
  const out = [];
  for (const place of order) {
    for (const l of rp.lots.filter(x => x.place === place && ok(x)).sort(fefo)) {
      const d = l.expiry ? daysTo(l.expiry, now) : null;
      out.push({ lot: l, place, placeName: (r.places.find(p => p.id === place) || {}).name || "", here: place === r.active, expired: d != null && d < 0, daysToExpiry: d, suggested: false });
    }
  }
  // 2.98.0: sensors of another type are backups (Francesco keeps a Libre 2 in case): listed after, picked only when
  // there's nothing in date of the type worn
  if (item === "sensors" && insulin) {
    for (const place of order) {
      for (const l of rp.lots.filter(x => x.place === place && x.item === "sensors" && x.left > 0 && x.insulin && x.insulin !== insulin).sort(fefo)) {
        const d = l.expiry ? daysTo(l.expiry, now) : null;
        out.push({ lot: l, place, placeName: (r.places.find(p => p.id === place) || {}).name || "", here: place === r.active, expired: d != null && d < 0, daysToExpiry: d, suggested: false, backup: true });
      }
    }
  }
  const main = out.filter(c => !c.backup);
  const pick = main.find(c => c.here && !c.expired) || main.find(c => !c.expired) || out.find(c => c.here && !c.expired) || out.find(c => !c.expired);
  if (pick) pick.suggested = true;
  return out;
}
/** Taking supplies from another place from now on. Using the travel kit is being away (`holiday`), until another place is used. */
export function switchPlace(s, place, at = Date.now()) {
  at = toMinute(at);
  const r = suppliesRule(s);
  if (place === POUCH_ID || !r.places.some(p => p.id === place) || place === r.active) return r;
  const holiday = place === TRAVEL_ID ? { since: at, home: r.active } : null;
  const usedFrom = r.usedFrom.length ? r.usedFrom : [{ at: 1, place: r.active }];
  return suppliesRule({ ...r, active: place, holiday, usedFrom: [...usedFrom, { at, place }] });
}
/** Switching tracking on: injections are taken from the place in use from now (earlier doses aren't counted anyway). */
export function enableSupplies(s, at = Date.now()) {
  at = toMinute(at);
  const r = suppliesRule(s);
  return suppliesRule({ ...r, enabled: true, usedFrom: r.usedFrom.length ? r.usedFrom : [{ at, place: r.active }] });
}

/** What to pack for a trip of `days`: twice what you'd use, from the place you leave. Pens are whole pens. */
export function packSuggestion({ days, needlesPerDay: npd, pens = {}, sensorDays = null }) {
  const d = num(days);
  if (!(d >= 1 && d <= 365)) return null;
  const needles = Math.ceil(d * (npd > 0 ? npd : 4) * TRAVEL_FACTOR);
  const penCount = p => p && p.perDay > 0 && p.capacity > 0 ? Math.max(1, Math.ceil((d * p.perDay * TRAVEL_FACTOR) / p.capacity)) : 1;
  // Sensors: twice the ones the trip would use at their wear length (a sensor can fall off), at least one
  const sensors = Math.max(1, Math.ceil((d / (sensorDays > 0 ? sensorDays : 14)) * TRAVEL_FACTOR));
  return { needles, bolusPen: penCount(pens.bolusPen), basalPen: penCount(pens.basalPen), sensors };
}
/**
 * 2.142.0: which boxes to take for `want` of one item: the ones still in date on `until` (YYYY-MM-DD, the day you're back),
 * expiring first; then, only if those aren't enough, ones that expire while you're away. Never a box past its date, nor the
 * box of needles in use. `whole`: full boxes (needles kept as boxes). Returns { lotId: count }.
 */
export function suggestPicks(lots, want, { until = null, now = Date.now(), whole = false } = {}) {
  const out = {};
  let need = Math.max(0, Math.round(num(want)) || 0);
  const ok = lots.filter(l => l.left > 0 && !l.open && !(l.expiry && daysTo(l.expiry, now) < 0)).sort(fefo);
  const short = l => !!(until && l.expiry && l.expiry < until);
  for (const l of [...ok.filter(l => !short(l)), ...ok.filter(short)]) {
    if (need <= 0) break;
    const k = whole ? l.left : Math.min(l.left, need);
    out[l.id] = k; need -= k;
  }
  return out;
}
/**
 * 2.145.0: the travel kit beside the stash it can be changed with: one row per box (per date and size for `whole` needle boxes),
 * [{ item, insulin, expiry, open, whole, kit: [lots in the kit], from: [lots in `home`], have, max }]. `have` is how many are
 * in the kit and `max` that plus what `home` has (in boxes when whole). What's in the kit first, then expiring first.
 */
export function kitRows(rp, home, { whole = false } = {}) {
  const rows = new Map();
  for (const l of rp.lots.filter(x => x.left > 0 && (x.place === TRAVEL_ID || x.place === home)).sort(fefo)) {
    const boxes = whole && l.item === "needles" && !l.open && !isPart(l);   // an opened box goes by its needles (2.146.0)
    const key = [l.item, l.insulin || "", boxes ? `${l.expiry || ""}|${l.left}` : `${rootOf(l.id)}|${l.expiry || ""}`].join("|");
    if (!rows.has(key)) rows.set(key, { item: l.item, insulin: l.insulin, expiry: l.expiry, open: false, whole: boxes, kit: [], from: [], have: 0, max: 0 });
    const w = rows.get(key), n = boxes ? 1 : l.left;
    if (l.open) w.open = true;
    (l.place === TRAVEL_ID ? w.kit : w.from).push(l);
    if (l.place === TRAVEL_ID) w.have += n;
    w.max += n;
  }
  return [...rows.values()].sort((a, b) => (b.have > 0 ? 1 : 0) - (a.have > 0 ? 1 : 0));
}
/** 2.145.0: changing a packed kit: `want` [{ row (from kitRows), count }]. More than the kit has comes out of `home`, less goes
 *  back there. Null when nothing changes or a count isn't possible (nothing is moved then). */
export function amendKit(s, { home, want = [] }, rp, at = Date.now()) {
  const take = [], back = [];
  for (const { row, count: c } of want) {
    const n = count(c);
    if (!(n >= 0) || n > row.max) return null;
    let need = Math.abs(n - row.have);
    for (const l of n > row.have ? row.from : row.kit) {
      if (need <= 0) break;
      const k = row.whole ? 1 : Math.min(l.left, need);
      (n > row.have ? take : back).push({ lot: l.id, count: row.whole ? l.left : k });
      need -= k;
    }
  }
  let next = s;
  if (back.length) next = moveLots(next, { from: TRAVEL_ID, to: home, picks: back }, rp, at);
  if (next && take.length) next = moveLots(next, { from: home, to: TRAVEL_ID, picks: take }, rp, at);
  return back.length || take.length ? next : null;
}
/** Everything left in the travel kit joins the stash in `to`; if the kit was in use, `to` is used from now. */
export function mergeKit(s, { to } = {}, at = Date.now()) {
  at = toMinute(at);
  let r = suppliesRule(s);
  if (!r.places.some(p => p.id === to && p.id !== TRAVEL_ID && !p.hidden)) return null;
  // `all`: whatever is left at that moment, worked out when replayed
  const ev = SUPPLY_ITEMS.map(item => ({ id: supplyId("m", at), at, type: "move", from: TRAVEL_ID, to, item, insulin: null, count: 1, all: true }));
  r = suppliesRule({ ...r, usedPens: null, events: [...r.events, ...ev] });
  return r.active === TRAVEL_ID ? switchPlace(r, to, at) : r;
}
/** A new home place. Returns null if the name is empty, already used, or there are already MAX_PLACES. */
export function addPlace(s, name, at = Date.now()) {
  const r = suppliesRule(s);
  const n = str(name, 30);
  if (!n || r.places.filter(p => !p.hidden).length >= MAX_PLACES || r.places.some(p => !p.hidden && p.name.toLowerCase() === n.toLowerCase())) return null;
  return suppliesRule({ ...r, places: [...r.places.filter(p => p.id !== TRAVEL_ID), { id: supplyId("pl", at), name: n }, ...r.places.filter(p => p.id === TRAVEL_ID)] });
}
export function renamePlace(s, id, name) {
  const r = suppliesRule(s);
  const n = str(name, 30);
  if (!n || r.places.some(p => p.id !== id && !p.hidden && p.name.toLowerCase() === n.toLowerCase())) return null;
  return suppliesRule({ ...r, places: r.places.map(p => p.id === id ? { ...p, name: n } : p) });
}
/** Removing a home place: only one that isn't in use, holds nothing and isn't the last one. */
export function removePlace(s, id, history = [], at = Date.now()) {
  const r = suppliesRule(s);
  if (id === TRAVEL_ID || id === r.active || homePlaces(r).length <= 1 || (r.holiday && r.holiday.home === id)) return null;
  const rp = replay(r, history, at);
  if (rp.lots.some(l => l.place === id && l.left > 0)) return null;
  // Its past (boxes, moves) stays in the record so counts elsewhere don't change; it is only hidden from the list.
  return suppliesRule({ ...r, places: r.places.map(p => p.id === id ? { ...p, hidden: true } : p) });
}

// ================= Next prescription (2.101.0) =================
// When to ask for more of each thing so you never hold less than `months` of it. What you hold is everything in every place
// (the travel kit too), counted in days at your recent use, with boxes that would expire before you got to them left out.
// You should ask once that drops to `months` plus the days a prescription takes to arrive; then ask for `months` of use
// (plus anything already short). Needles go by injections, pens by units (or the days a pen may be used, if that is
// sooner), sensors by their wear length. Nothing here changes a dose.

// Pens a day at `u` units a day: by units, or by the days an open pen may be used if that is sooner
function penRate(u, p) {
  const r = Math.max(u > 0 && p && p.capacity > 0 ? u / p.capacity : 0, p && p.discardDays > 0 ? 1 / p.discardDays : 0);
  return r > 0 ? r : null;
}
/** 2.146.0: the same rates with what you say you use a day (rule.use) in place of the estimate, where you've said. */
export function ownRates(rule, rates, pens = {}) {
  const u = rule.use, out = { ...rates };
  if (u.needles) out.needles = u.needles;
  if (u.bolusUnits) { out.bolusUnits = u.bolusUnits; out.bolusPen = penRate(u.bolusUnits, pens.bolus); }
  if (u.basalUnits) { out.basalUnits = u.basalUnits; out.basalPen = penRate(u.basalUnits, pens.basal); }
  return out;
}
/** 2.147.0: days left in a pen already started, at `units` a day: until it's empty or past the days an open pen may be used.
 *  `pen` = { left, startedAt, discardDays }. Null without a daily use. */
export function openPenDays(pen, units, now = Date.now()) {
  if (!(units > 0)) return null;
  const keep = pen.discardDays > 0 ? Math.max(0, pen.discardDays - (now - pen.startedAt) / DAY) : Infinity;
  return Math.max(0, Math.min(pen.left / units, keep));
}
/**
 * 2.146.0: how long `lots` (the travel kit's) last at `rates`: { items: [{ item, insulin, left, days, wasted }], first: the
 * item that runs out first, or null }. Spares only: the pen and sensor in use come on top. Boxes are used before their date
 * (`wasted` = what would expire first). Another basal insulin than the plan's and backup sensors aren't counted.
 * `inUse` (2.147.0) = days left in the pens in use and the sensor worn when they're counted too ({ bolusPen, basalPen, sensors }): they go first.
 */
export function kitDays(lots, rates, { now = Date.now(), basalInsulin = null, sensorType = null, inUse = {} } = {}) {
  const items = [];
  for (const item of SUPPLY_ITEMS) {
    const want = item === "basalPen" ? basalInsulin : item === "sensors" ? sensorType : null;
    const mine = lots.filter(l => l.item === item && l.left > 0 && (!want || l.insulin === want || l.insulin == null));
    if (!mine.length && !(inUse[item] > 0)) continue;
    const c = coverDays(mine, rates[item], now, inUse[item] || 0);
    items.push({ item, insulin: want || (mine[0] ? mine[0].insulin : null), left: mine.reduce((t, l) => t + l.left, 0), days: c ? Math.floor(c.days) : null, wasted: c ? c.wasted : 0 });
  }
  const known = items.filter(i => i.days != null);
  return { items, first: known.length ? known.reduce((a, b) => b.days < a.days ? b : a) : null };
}

/** Use a day of each item: { needles, bolusPen, basalPen, sensors, bolusUnits, basalUnits, days } (null where the log can't
 *  tell yet). `days` is the stretch of log used: the last `window` days, or since the first injection if that is sooner;
 *  under 3 days of log is too little to go on. `pens` = { bolus: { capacity, discardDays }, basal: { ... } }. */
export function usageRates(history, { now = Date.now(), window = 28, pens = {}, sensorDays = null } = {}) {
  const inj = (history || []).filter(e => isInjection(e) && e.ts <= now);
  const first = inj.length ? Math.min(...inj.map(e => e.ts)) : null;
  const span = first == null ? 0 : Math.min(window, (now - first) / DAY);
  const recent = inj.filter(e => e.ts > now - span * DAY - 1);
  const enough = span >= 3 && recent.length > 0;
  const per = n => enough ? n / span : null;
  const units = kind => per(recent.reduce((t, e) => t + penDoseOf(e, kind), 0));
  const bolusUnits = units("bolus"), basalUnits = units("basal");
  return {
    needles: per(recent.length), bolusUnits, basalUnits,
    bolusPen: penRate(bolusUnits, pens.bolus), basalPen: penRate(basalUnits, pens.basal),
    sensors: sensorDays > 0 ? 1 / sensorDays : null,
    days: Math.round(span * 10) / 10
  };
}

/** How many days `lots` ([{ left, expiry }]) last at `perDay`, starting `start` days from now (the pen or sensor in use goes
 *  first), each used before its expiry date (the one expiring first first). What would expire before its turn is `wasted`. */
export function coverDays(lots, perDay, now = Date.now(), start = 0) {
  if (!(perDay > 0)) return null;
  const live = lots.filter(l => l.left > 0).map(l => ({ ...l, end: l.expiry ? daysTo(l.expiry, now) + 1 : Infinity }))
    .filter(l => l.end > 0).sort((a, b) => a.end - b.end || a.addedAt - b.addedAt);
  let t = Math.max(0, start) || 0, wasted = 0;
  const waste = [];
  for (const l of live) {
    const usable = Math.min(l.left, Math.max(0, (l.end - t) * perDay));
    const lost = Math.floor(l.left - usable + 1e-9);
    if (lost > 0) { wasted += lost; waste.push({ id: l.id, place: l.place, expiry: l.expiry, lost }); }
    t += usable / perDay;
  }
  return { days: Math.round(t * 10) / 10, wasted, waste };
}

const isoDay = (now, add) => { const t = new Date(now); const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/**
 * The plan: { months, keepDays, leadDays, items: [{ item, insulin, perDay, have, cover, months, askIn, askOn, due, ask,
 * askBoxes, wasted, waste, backups }], next: the earliest askOn, due: items to ask for now }. Only items you keep boxes of.
 * `inUse` = days left on the pen / sensor in use ({ bolusPen, basalPen, sensors }); `basalInsulin` / `sensorType` say
 * which basal pens and sensors count (others are backups, untyped boxes count).
 */
export function stashPlan(rule, rp, rates, { now = Date.now(), basalInsulin = null, sensorType = null, inUse = {} } = {}) {
  const r = rule, keepDays = Math.round(r.stash.months * MONTH_DAYS), lead = r.stash.leadDays;
  const items = [];
  for (const item of SUPPLY_ITEMS) {
    if (!r.boxes.some(b => b.item === item)) continue;   // not something you keep boxes of
    const want = item === "basalPen" ? basalInsulin : item === "sensors" ? sensorType : null;
    const all = rp.lots.filter(l => l.item === item && l.left > 0);
    const lots = want ? all.filter(l => l.insulin === want || l.insulin == null) : all;
    const backups = want ? all.filter(l => l.insulin && l.insulin !== want).reduce((t, l) => t + l.left, 0) : 0;
    const have = lots.reduce((t, l) => t + l.left, 0);
    const perDay = rates[item] > 0 ? rates[item] : null;
    const base = { item, insulin: want, perDay, have, backups };
    if (!perDay) { items.push({ ...base, cover: null }); continue; }
    const c = coverDays(lots, perDay, now, item === "needles" ? 0 : inUse[item] || 0);
    const askIn = Math.floor(c.days - keepDays - lead);
    const due = askIn <= 0;
    const need = perDay * (keepDays + Math.max(0, keepDays + lead - c.days));
    const ask = Math.max(1, Math.ceil(need - 1e-9));
    items.push({ ...base, cover: c.days, months: Math.round((c.days / MONTH_DAYS) * 10) / 10, askIn: Math.max(0, askIn),
      askOn: isoDay(now, Math.max(0, askIn)), due, ask: item === "needles" ? Math.ceil(ask / NEEDLE_BOX) * NEEDLE_BOX : ask,
      askBoxes: item === "needles" ? Math.ceil(ask / NEEDLE_BOX) : null, wasted: c.wasted, waste: c.waste });
  }
  const known = items.filter(i => i.cover != null);
  const next = known.length ? known.map(i => i.askOn).sort()[0] : null;
  return { months: r.stash.months, keepDays, leadDays: lead, items, next, due: known.filter(i => i.due) };
}
