// Sport after a meal (2.110.0). Francesco: when he did sport after logging a meal, the app should notice it afterwards and
// treat the meal as a sport meal. SPORT_WIDTH (default 390), SPORT_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";
import { makeActivityEntry } from "../../js/activity.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.SPORT_WIDTH || 390), dark = process.env.SPORT_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const HOUR = 3600000, now = Date.now();
const meal = (id, ts, over = {}) => ({ id, ts, mealType: "breakfast", items: [{ name: "Porridge", grams: 60, carbs: 36, kcal: 220 }], totalCarbs: 36, totalKcal: 220, mealDose: 3, correctionDose: 0, noInsulin: false, glucose: 110, ratioLabel: "Morning", ratioValue: 12, periodName: "Morning", ...over });
const sporty = meal("m-sport", now - 3 * HOUR), quiet = meal("m-quiet", now - 27 * HOUR);
const run = { ...makeActivityEntry({ type: "run", minutes: 45, intensity: "moderate", ts: now - 2 * HOUR, now }), id: "a-run" };
const settings = {
  darkMode: dark, darkModeAuto: false,
  timeRatios: [{ id: "tr-m", name: "Morning", ratio: 12, start: "00:00", end: "23:59", color: "#C93400" }],
  activityRatios: [{ id: "ar-sport", name: "Sport", ratio: 18, color: "#8B5CF6" }]
};
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ settings, history: [run, sporty, quiet] });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
const vis = sel => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`);
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);

t.section(`LOG (${tag}): the meal followed by a run is tagged Sport, the other isn't`);
await dev.tab("history"); await sleep(700);
const chips = await dev.eval(`Object.fromEntries([...document.querySelectorAll(".history-entry--meal")].map(r => [r.dataset.id, !!r.querySelector(".sport-chip")]))`);
t.check("Sport chip on the meal before the run", chips["m-sport"] === true, JSON.stringify(chips));
t.check("no chip on the quiet meal", chips["m-quiet"] === false);
const chipLook = await dev.eval(`(() => { const c = document.querySelector(".sport-chip"); const s = getComputedStyle(c); return { color: s.color, h: Math.round(c.getBoundingClientRect().height) }; })()`);
t.check("the chip is the small teal chip", chipLook.h <= 20 && /rgb\((14, 124, 134|111, 208, 216)\)/.test(chipLook.color), JSON.stringify(chipLook));
await dev.eval(`document.querySelector('.history-entry--meal[data-id="m-sport"]').click()`); await sleep(400);
const detail = await txt('.history-entry--meal[data-id="m-sport"] .history-entry__sport');
t.check("opened, it names the run and when, and how it's counted", /Run/.test(detail) && /45 min/.test(detail) && /1 h after/.test(detail) && /Counted with Sport/.test(detail), detail);
if (SHOTS) { await dev.eval(`document.querySelector('.history-entry--meal[data-id="m-sport"]').scrollIntoView({ block: "center" })`); await dev.shot(`${SHOTS}/sport-log-${tag}.png`); }

t.section("TRENDS: Ratio by time of day counts it with Sport");
await dev.eval(`document.querySelector('#history-segmented [data-seg="trends"], #history-segmented button:nth-child(2)').click()`); await sleep(900);
await dev.eval(`(() => { const b = document.querySelector('[data-actfilter="all"], [data-activityfilter="all"]'); if (b) b.click(); })()`); await sleep(500);
const rows = await dev.eval(`[...document.querySelectorAll("#trend-ideal .idr")].map(r => r.textContent.replace(/\\s+/g, " ").trim())`);
const sportRow = rows.find(r => /^Sport/.test(r)) || "", morningRow = rows.find(r => /^Morning/.test(r)) || "";
t.check("the Sport row has 1 meal", /1 meal\b/.test(sportRow), sportRow);
t.check("Morning keeps only the quiet meal", /1 meal\b/.test(morningRow), morningRow);
if (SHOTS) { await dev.eval(`document.getElementById("trend-card-ideal").scrollIntoView({ block: "start" })`); await dev.shot(`${SHOTS}/sport-trends-${tag}.png`); }

t.section("EDIT MEAL: the tick follows the app, unticking saves an override, re-ticking removes it");
await dev.eval(`document.querySelector('#history-segmented [data-seg="log"], #history-segmented button:nth-child(1)').click()`); await sleep(400);
await dev.eval(`document.querySelector('[data-edit="m-sport"]').click()`); await sleep(500);
t.check("ticked on the sport meal", (await vis("#em-sport-row")) && await dev.eval(`document.getElementById("em-sport").checked`));
if (SHOTS) { await dev.eval(`document.getElementById("em-sport-row").scrollIntoView({ block: "center" })`); await dev.shot(`${SHOTS}/sport-edit-${tag}.png`); }
await dev.click("#em-sport-row"); await sleep(150);
await dev.click("#em-save"); await sleep(600);
let st = await localState(dev), e = st.history.find(h => h.id === "m-sport");
t.check("unticked: saved as sportAfter false, dose and ratio unchanged", e.sportAfter === false && e.mealDose === 3 && e.ratioLabel === "Morning" && e.ratioValue === 12, JSON.stringify(e).slice(0, 260));
t.check("and the chip is gone", !(await dev.eval(`!!document.querySelector('.history-entry--meal[data-id="m-sport"] .sport-chip')`)));
await dev.eval(`document.querySelector('[data-edit="m-sport"]').click()`); await sleep(500);
await dev.click("#em-sport-row"); await sleep(150);
await dev.click("#em-save"); await sleep(600);
st = await localState(dev); e = st.history.find(h => h.id === "m-sport");
t.check("ticked again: agrees with the app, so nothing is stored", !("sportAfter" in e), JSON.stringify(e).slice(0, 200));
await dev.eval(`document.querySelector('[data-edit="m-quiet"]').click()`); await sleep(500);
t.check("the quiet meal opens unticked", !(await dev.eval(`document.getElementById("em-sport").checked`)));
await dev.click("#em-sport-row"); await sleep(150);
await dev.click("#em-save"); await sleep(600);
st = await localState(dev);
t.check("ticked by hand: sportAfter true", st.history.find(h => h.id === "m-quiet").sportAfter === true);

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
