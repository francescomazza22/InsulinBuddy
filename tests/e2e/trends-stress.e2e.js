// Trends stress test in the real app (2.113.1). Seeds a random 5-week history with every kind of entry (and glucose
// readings), then taps the 7/14/30 days switch, the Without/Near/All chips and the best-guess chips in a random order, many
// times over, and after every tap reads what the screen shows: the six tiles, the chip counts, the caption, the meal-type
// breakdown, a few tapped days and the "Glucose after meals" count. Each is compared with the reference maths in
// tests/unit/trend-fixture.js (no app code). Then a reload (choices remembered) and phone/iPad/desktop widths.
// TS_SEED=<n> picks the history; TS_TAPS=<n> the number of taps (default 60); TS_HISTORY=<file.json> runs it on a history
// file instead (e.g. a private copy of real data: it is only read, never written to the repo).
import fs from "node:fs";
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";
import { makeActivityEntry } from "../../js/activity.js";
import { nearActivity, activitySkip, ACTIVITY_FILTERS } from "../../js/activity-stats.js";
import { guessSummary, guessSkip, anySkip, GUESS_FILTERS } from "../../js/carb-guess.js";
import { postMealCurves } from "../../js/insights.js";
import { MIN, HOUR, DAY, rng, pick, r1, history as makeHistory, reference, localDay, isGuessRef } from "../unit/trend-fixture.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEED = Number(process.env.TS_SEED || 4242), TAPS = Number(process.env.TS_TAPS || 60);
const r = rng(SEED), now = Date.now();

// The history, in the shape the app saves (items, activity and basal fields)
let raw = process.env.TS_HISTORY ? JSON.parse(fs.readFileSync(process.env.TS_HISTORY, "utf8")) : makeHistory(r, now);
const history = raw.map(e => {
  if (e.entryType === "activity") return { ...makeActivityEntry({ type: "cycle", minutes: e.durationMin, intensity: e.intensity, ts: e.ts, now: e.ts }), id: e.id };
  if (e.entryType === "basal") return { ...e, items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0, basalSlot: "pm", periodName: "evening" };
  return { items: e.totalCarbs > 0 ? [{ refType: "food", refId: "s1", name: "Pane comune", grams: Math.round(e.totalCarbs / 0.65), carbsPer100g: 65, carbs: e.totalCarbs, kcal: 0 }] : [], totalKcal: 0, glucose: null, glycemicLoad: null, noInsulin: false, ...e };
}).sort((a, b) => b.ts - a.ts);
const near = nearActivity(history);
const readings = [];
for (let x = Math.floor((now - 32 * DAY) / (5 * MIN)) * 5 * MIN; x <= now; x += 5 * MIN) readings.push({ sgv: Math.round(140 + 60 * Math.sin(x / (3 * HOUR)) + 20 * Math.sin(x / 7e6)), date: x, direction: "Flat" });

const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS });
be.glucose = entriesToGlucoseRows(readings, "user-1");
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456", timeRatios: [{ id: "tr-m", name: "Morning", ratio: 12, start: "05:30", end: "11:00" }, { id: "tr-l", name: "Lunch", ratio: 10, start: "11:00", end: "15:00" }, { id: "tr-e", name: "Evening", ratio: 15, start: "15:00", end: "05:30" }], activityRatios: [{ id: "ar-sport", name: "Sport", ratio: 18 }] } }), updated_at: be.stamp() };

const W = Number(process.env.TS_WIDTH || 390);
let dev = await openDevice(app, { width: W, height: 900, mobile: W < 1000, tz: "Europe/London", inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2000 });
const errors = [];
await dev.eval(`window.__errs = []; addEventListener("error", e => __errs.push(String(e.message))); addEventListener("unhandledrejection", e => __errs.push(String(e.reason)));`);
await dev.tab("history"); await dev.click('[data-seg="trends"]'); await sleep(400);

// What the screen shows right now
const READ = `(() => {
  const tiles = {}; document.querySelectorAll("#trend-stats .trend-stat-card").forEach(c => { tiles[c.querySelector(".trend-stat-card__label").textContent] = c.querySelector(".trend-stat-card__value").textContent; });
  const chips = (box) => { const out = {}; const b = document.getElementById(box); if (!b || b.closest("[hidden]")) return null; b.querySelectorAll("button").forEach(x => { out[x.dataset.actfilter || x.dataset.guessfilter] = { n: (x.querySelector("small") || {}).textContent, on: x.classList.contains("is-active") }; }); return out; };
  const breakdown = {}; document.querySelectorAll("#trend-meal-breakdown .meal-break-row").forEach(row => { breakdown[row.querySelector(".meal-break-row__name").textContent] = { count: row.querySelector(".meal-break-row__count").textContent, sub: row.querySelector(".meal-break-row__sub").textContent }; });
  const curveBtn = [...document.querySelectorAll("#trend-insights .ins-groups button")].find(b => b.textContent.startsWith("All meals"));
  return { tiles, act: chips("trend-activity-filter"), guess: chips("trend-guess-filter"), caption: document.getElementById("trend-caption").textContent,
    hint: document.getElementById("trend-activity-filter-hint").textContent, breakdown, range: (document.querySelector("#trends-range-segmented .is-active") || {}).dataset?.range,
    curve: curveBtn ? Number(curveBtn.querySelector("small").textContent) : null, insightsLoaded: !!document.querySelector("#trend-insights .ins-card"),
    wide: document.documentElement.scrollWidth > innerWidth + 1 };
})()`;
const MEAL_LABEL = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

function expected(days, actF, guessF) {
  const ref0 = reference(history, days, now, () => false);
  const meals = ref0.meals, nearN = meals.filter(near).length;
  const g = guessSummary(ref0.inRange);
  const guessedRef = ref0.inRange.filter(isGuessRef).length;
  const effAct = nearN > 0 ? actF : "all", effGuess = guessedRef > 0 ? guessF : "all";
  const skip = anySkip(guessSkip(effGuess), activitySkip(effAct, near));
  const ref = reference(history, days, now, skip);
  const bd = {};
  for (const type of ["breakfast", "lunch", "dinner", "snack"]) {
    const list = ref.inRange.filter(e => e.mealType === type && !e.noInsulin && e.totalCarbs > 0);
    if (!list.length) continue;
    const dosed = list.filter(e => e.mealDose > 0 && !skip(e)), u = dosed.reduce((s, e) => s + e.mealDose, 0);
    bd[MEAL_LABEL[type]] = { count: list.length, gpu: u > 0 ? r1(dosed.reduce((s, e) => s + e.totalCarbs, 0) / u) : null };
  }
  const curve = postMealCurves(ref.inRange, readings.map(x => ({ at: x.date, mgdl: x.sgv })), { hours: 4, stepMin: 15, skip });
  const all = curve.groups.find(x => x.label === "All meals");
  return { ref, nearN, other: meals.length - nearN, meals: meals.length, g, guessedRef, effAct, effGuess, bd, curve: all ? all.count : null };
}
const fmt1 = v => String(r1(v));

async function verify(days, actF, guessF, label) {
  await dev.waitFor(`document.querySelector("#trend-insights .ins-card, #trend-insights .trend-caption")`, 6000).catch(() => {});
  await sleep(120);
  const s = await dev.eval(READ), e = expected(days, actF, guessF), tag = `[${label}] ${days}d ${e.effAct}/${e.effGuess}`;
  const want = {
    "Meals logged": String(e.meals), "Avg carbs / day": fmt1(e.ref.avgCarbs) + "g", "Avg dose / day": fmt1(e.ref.avgDose) + "u",
    "Carbs per unit": e.ref.gPerU == null ? "—" : e.ref.gPerU + "g/u", "Corrections": String(e.ref.corrections), "Lows treated": String(e.ref.lows)
  };
  const bad = Object.keys(want).filter(k => s.tiles[k] !== want[k]);
  t.check(`${tag}: all six tiles right`, bad.length === 0, bad.map(k => `${k}: screen ${s.tiles[k]} vs ${want[k]}`).join("; "));
  t.check(`${tag}: period switch shows ${days} days`, s.range === String(days), s.range);
  if (e.nearN > 0) {
    t.check(`${tag}: activity chip counts ${e.other}/${e.nearN}/${e.meals}`, s.act && s.act.without.n === String(e.other) && s.act.only.n === String(e.nearN) && s.act.all.n === String(e.meals), JSON.stringify(s.act));
    t.check(`${tag}: the tapped activity chip is the lit one`, s.act && s.act[actF].on && ACTIVITY_FILTERS.filter(f => s.act[f].on).length === 1, JSON.stringify(s.act));
    t.check(`${tag}: hint says ${e.nearN} of ${e.meals}`, s.hint.startsWith(`${e.nearN} of ${e.meals} meals`), s.hint);
  } else t.check(`${tag}: no meals near a workout, so no activity chips`, s.act === null, JSON.stringify(s.act));
  if (e.guessedRef > 0) {
    t.check(`${tag}: best-guess chips ${e.g.counted}/${e.g.meals}`, s.guess && s.guess.counted.n === String(e.g.counted) && s.guess.all.n === String(e.g.meals), JSON.stringify(s.guess));
    t.check(`${tag}: the tapped best-guess chip is the lit one`, s.guess && s.guess[guessF].on, JSON.stringify(s.guess));
  } else t.check(`${tag}: no best guesses, so no best-guess chips`, s.guess === null, JSON.stringify(s.guess));
  const capWant = e.effAct === "without" ? "carbs per unit: without meals near a workout" : e.effAct === "only" ? "carbs per unit: only meals near a workout" : null;
  t.check(`${tag}: caption says which meals carbs per unit used`, capWant ? s.caption.includes(capWant) : !s.caption.includes("carbs per unit:"), s.caption);
  const bdBad = Object.entries(e.bd).filter(([k, v]) => { const row = s.breakdown[k]; if (!row) return true; const m = row.sub.match(/([\d.]+) g carbs per unit/); return row.count !== `${v.count} meal${v.count === 1 ? "" : "s"}` || (v.gpu == null ? !!m : !m || m[1] !== String(v.gpu)); });
  t.check(`${tag}: meal-type breakdown (counts and carbs per unit)`, bdBad.length === 0 && Object.keys(s.breakdown).length === Object.keys(e.bd).length, JSON.stringify({ screen: s.breakdown, want: e.bd }));
  if (s.insightsLoaded || e.curve != null) t.check(`${tag}: Glucose after meals uses ${e.curve} meals`, s.curve === e.curve, `screen ${s.curve}`);
  t.check(`${tag}: no sideways scroll`, !s.wide);
}

async function tapDays(days) {
  const ref = reference(history, days, now, () => false);
  const idxs = [...new Set([0, days - 1, Math.floor(r() * days), Math.floor(r() * days)])];
  for (const i of idxs) {
    await dev.eval(`document.querySelector('#trend-chart-carbs .trend-chart__hit[data-idx="${i}"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))`);
    await sleep(60);
    const txt = await dev.text("#trend-chart-carbs .trend-readout"), d = ref.perDay[i];
    const ok = d.n === 0 ? txt.includes("nothing logged") : (d.carbs > 0 ? txt.includes(`${Math.round(d.carbs)} g carbs`) : txt.includes("no carbs")) && (d.guess > 0 ? txt.includes(`≈${Math.round(d.guess)} g a guess`) : !txt.includes("a guess")) && txt.includes(`${d.n} entr`);
    t.check(`${days}d: tapped day ${i} says ${Math.round(d.carbs)} g${d.guess ? `, ≈${Math.round(d.guess)} g a guess` : ""}, ${d.n} entries`, ok, txt);
    await dev.eval(`document.querySelector('#trend-chart-carbs .trend-chart__hit[data-idx="${i}"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))`);   // untap
    await sleep(40);
  }
}

t.section(`HISTORY seed ${SEED}: ${history.length} entries`);
{
  const e30 = expected(30, "all", "all");
  console.log(`   30 days: ${e30.meals} meals, ${e30.nearN} near a workout, ${e30.guessedRef} best guesses, ${e30.ref.lows} lows, ${e30.ref.corrections} corrections`);
}

t.section("EVERY COMBINATION, in order");
let days = 14, actF = "without", guessF = "counted";
for (const d of [7, 14, 30]) {
  await dev.click(`#trends-range-segmented [data-range="${d}"]`); days = d; await sleep(250);
  for (const a of ACTIVITY_FILTERS) for (const g of GUESS_FILTERS) {
    if (await dev.eval(`!!document.querySelector('#trend-activity-filter [data-actfilter="${a}"]') && !document.getElementById("trend-card-activity-filter").hidden`)) { await dev.click(`#trend-activity-filter [data-actfilter="${a}"]`); actF = a; }
    if (await dev.eval(`!document.getElementById("trend-card-guess-filter").hidden`)) { await dev.click(`#trend-guess-filter [data-guessfilter="${g}"]`); guessF = g; }
    await sleep(150);
    await verify(days, actF, guessF, "grid");
  }
  await tapDays(d);
}

t.section(`RANDOM TAPS (${TAPS})`);
for (let i = 0; i < TAPS; i++) {
  const what = pick(r, ["range", "act", "act", "guess", "same"]);
  if (what === "range") { days = pick(r, [7, 14, 30]); await dev.click(`#trends-range-segmented [data-range="${days}"]`); }
  else if (what === "act" && !(await dev.eval(`document.getElementById("trend-card-activity-filter").hidden`))) { actF = pick(r, ACTIVITY_FILTERS); await dev.click(`#trend-activity-filter [data-actfilter="${actF}"]`); }
  else if (what === "guess" && !(await dev.eval(`document.getElementById("trend-card-guess-filter").hidden`))) { guessF = pick(r, GUESS_FILTERS); await dev.click(`#trend-guess-filter [data-guessfilter="${guessF}"]`); }
  else if (what === "same" && !(await dev.eval(`document.getElementById("trend-card-activity-filter").hidden`))) await dev.click(`#trend-activity-filter [data-actfilter="${actF}"]`);   // tapping the lit chip again changes nothing
  await sleep(120);
  await verify(days, actF, guessF, `tap ${i + 1} ${what}`);
}

t.section("RELOAD: choices remembered, same figures");
await dev.go(); await sleep(1500);
await dev.tab("history"); await dev.click('[data-seg="trends"]'); await sleep(400);
const shownRange = Number(await dev.eval(`document.querySelector("#trends-range-segmented .is-active").dataset.range`));
await dev.click(`#trends-range-segmented [data-range="${days}"]`); await sleep(300);
t.check("activity choice remembered", (await dev.eval(`localStorage.getItem("insulinBuddy.activityFilter")`)) === actF);
await verify(days, actF, guessF, `after reload (range shown first: ${shownRange})`);

t.section("OTHER WIDTHS");
for (const [w, h, m] of [[820, 1180, true], [1280, 900, false]]) {
  await dev.resize(w, h, m); await sleep(400);
  await verify(days, actF, guessF, `${w}px`);
}

const errs = await dev.eval(`window.__errs || []`).catch(() => []);
t.check("no JS errors", errs.length === 0, errs.join(" | "));
await dev.close(); await app.close?.();
process.exit(t.summary() ? 0 : 1);
