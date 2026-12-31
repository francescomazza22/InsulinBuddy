// 2.137.0: the Active insulin & carbs sheet's Glucose chart shows what was logged (meals, corrections, basal, activity) as
// icons above the line; tapping one opens a details card under the chart, in place of the key and sentence. The sheet keeps its size.
// Env: GM_WIDTH (default 390), GM_DARK=1, SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.GM_WIDTH || 390), DARK = process.env.GM_DARK === "1", SHOTS = process.env.SHOTS;
const sfx = `${W}${DARK ? "-dark" : ""}`;
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });

const MIN = 60000, HOUR = 3600000;
const nowMs = Math.floor(Date.now() / (5 * MIN)) * 5 * MIN;
const lunch = nowMs - 4 * HOUR, corr = nowMs - 90 * MIN, basal = nowMs - 9 * HOUR, old = nowMs - 30 * HOUR;
const glucoseAt = at => { let g = 110; const m = (at - lunch) / MIN; if (m > 0 && m < 210) g += m < 60 ? 100 * (m / 60) : 100 * (1 - (m - 60) / 150); return Math.round(g); };
const entries = [];
for (let at = nowMs - 26 * HOUR; at <= nowMs - 2 * MIN; at += 5 * MIN) entries.push({ sgv: glucoseAt(at), date: at, direction: "Flat" });
be.glucose = entriesToGlucoseRows(entries, "user-1");
be.ns.entries = entries;
const history = [
  meal("lunch1", lunch, { totalCarbs: 65, mealDose: 6, correctionDose: 0.5, ratioValue: 10, ratioLabel: "Lunch",
    items: [{ refType: "food", refId: "s1", name: "Pasta al pomodoro", grams: 80, carbs: 56, kcal: 290 }, { refType: "food", refId: "s2", name: "Banana", grams: 40, carbs: 9, kcal: 36 }] }),
  { id: "corr1", ts: corr, mealType: "correction", items: [], totalCarbs: 0, totalKcal: 0, mealDose: 0, correctionDose: 1, noInsulin: false, glucose: 190, ratioLabel: "", ratioValue: null },
  { id: "bas1", ts: basal, entryType: "basal", mealType: "basal", basalDose: 14, basalSlot: "pm", items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0 },
  meal("old1", old)   // outside every window but 24 h? (30 h ago: never shown)
];
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { units: "mgdl", isf: 50, target: 110, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456" } }), updated_at: be.stamp() };

const dev = await openDevice(app, { width: W, height: 900, mobile: W < 700, dark: DARK, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
const clickMark = async sel => {   // a real mouse click at the icon's centre (SVG elements have no .click())
  const p = JSON.parse(await dev.eval(`JSON.stringify((() => { const r = document.querySelector(${JSON.stringify(sel)} + " .aiog-mark__dot").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })())`));
  for (const type of ["mousePressed", "mouseReleased"]) await dev.cdp.send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1 });
  await sleep(250);
};
const chartBox = () => dev.eval(`JSON.stringify((() => { const r = document.querySelector("#aiog-content .aiog-chart").getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; })())`);

// size of the chart on the Now tab, to compare
await dev.click(".active-panel"); await sleep(600);
const nowBox = await chartBox();
await dev.click(`#aiog-tabs [data-tab="glucose"]`); await sleep(600);
await dev.waitFor(`!!document.querySelector("#aiog-content .aiog-mark")`, 20000, 300);

t.section(`ICONS (${W}px${DARK ? ", dark" : ""}, 6 h)`);
const kinds = await dev.eval(`[...document.querySelectorAll("#aiog-content .aiog-mark")].map(m => (m.getAttribute("aria-label").match(/^[\\d:.]+(?: [AP]M)? ([^:]+):/) || [])[1]).join("|")`);
t.check("6 h window: the lunch and the correction, not the basal 9 h ago", /Lunch/.test(kinds) && /Correction/.test(kinds) && !/Basal/.test(kinds), kinds);
t.check("labels say carbs and insulin", await dev.eval(`[...document.querySelectorAll("#aiog-content .aiog-mark")].some(m => /65 g carbs, 6\\.5 u/.test(m.getAttribute("aria-label")))`));
t.check("key says how the window split (2.159.0: the icons name themselves when tapped)", /Low\s*\d+%\s*In range\s*\d+%\s*High\s*\d+%/.test(await dev.text("#aiog-content .aiog-legend")), await dev.text("#aiog-content .aiog-legend"));
t.check("icons sit above the plot, not over the line", await dev.eval(`(() => { const d = document.querySelector("#aiog-content .aiog-mark__dot").getBoundingClientRect(); const top = document.querySelector("#aiog-content .glu-line").getBoundingClientRect().top; return d.bottom <= top + 1; })()`));
t.check("the chart keeps the Now tab's size and place", (await chartBox()) === nowBox, `${await chartBox()} vs ${nowBox}`);
if (SHOTS) await dev.shot(`${SHOTS}/gm-icons-${sfx}.png`);

t.section("DETAILS CARD");
const lunchSel = `#aiog-content .aiog-mark[aria-label*="Lunch"]`;
const sheetH = () => dev.eval(`Math.round(document.querySelector(".sheet").getBoundingClientRect().height)`);
const hBefore = await sheetH();
await clickMark(lunchSel);
let card = await dev.text("#aiog-content .aiog-ev");
t.check("tap opens a card with the foods and their carbs", /Pasta al pomodoro/.test(card) && /80 g, 56 g carbs/.test(card) && /Banana/.test(card), card);
t.check("carbs, insulin split meal/correction, and ratio", /Carbs\s*65 g/.test(card) && /Insulin\s*6\.5 u \(6 u meal, \+0\.5 u correction\)/.test(card) && /Ratio\s*Lunch 1u:10g/.test(card), card);
t.check("what glucose did: then, highest, lowest, 2 h later", /Glucose then\s*110 mg\/dL/.test(card) && /Highest in 3 h\s*210 mg\/dL/.test(card) && /Lowest in 3 h/.test(card) && /2 h later\s*\d+ mg\/dL/.test(card), card);
// (a desktop scrollbar may take a few px of width when the card makes the sheet scroll, so only the chart's top is compared)
t.check("card sits under the chart in place of the key and sentence; chart and sheet unchanged", JSON.parse(await chartBox())[0] === JSON.parse(nowBox)[0] && await dev.eval(`(() => { const c = document.querySelector("#aiog-content .aiog-ev").getBoundingClientRect(), b = document.querySelector("#aiog-content .aiog-chart").getBoundingClientRect(); return c.top >= b.bottom - 1 && getComputedStyle(document.querySelector("#aiog-content .aiog-legend")).display === "none" && getComputedStyle(document.querySelector("#aiog-content .aiog-say")).display === "none"; })()`) && (await sheetH()) === hBefore, `sheet ${hBefore} -> ${await sheetH()}, chart ${await chartBox()} vs ${nowBox}, ${await dev.eval(`(() => { const c = document.querySelector("#aiog-content .aiog-ev").getBoundingClientRect(), b = document.querySelector("#aiog-content .aiog-chart").getBoundingClientRect(); return [c.top, b.bottom, getComputedStyle(document.querySelector("#aiog-content .aiog-legend")).display, getComputedStyle(document.querySelector("#aiog-content .aiog-say")).display].join(","); })()`)}`);
t.check("the tapped icon is ringed", await dev.eval(`document.querySelectorAll("#aiog-content .aiog-mark.is-picked").length === 1`));
if (SHOTS) await dev.shot(`${SHOTS}/gm-card-${sfx}.png`);
await dev.click("[data-aiog-expected]"); await sleep(400);
t.check("switching Expected on keeps the card open", /Pasta al pomodoro/.test(await dev.text("#aiog-content .aiog-ev")));
await clickMark(lunchSel);
t.check("tapping the same icon again closes it", await dev.eval(`!document.querySelector(".aiog-ev")`));
await clickMark(`#aiog-content .aiog-mark[aria-label*="Correction"]`);
card = await dev.text("#aiog-content .aiog-ev");
t.check("correction card: 1 u, glucose then", /Insulin\s*1 u/.test(card) && /Glucose then/.test(card) && !/Carbs/.test(card), card);
await dev.click("[data-aiog-ev-close]"); await sleep(150);
t.check("the X closes it and the key and sentence come back", await dev.eval(`!document.querySelector(".aiog-ev") && getComputedStyle(document.querySelector("#aiog-content .aiog-legend")).display !== "none"`));
await dev.eval(`document.querySelector('#aiog-content .aiog-mark').focus(); document.querySelector('#aiog-content .aiog-mark').dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))`); await sleep(150);
t.check("Enter on a focused icon opens it (keyboard)", await dev.eval(`!!document.querySelector(".aiog-ev")`));

t.section("12 H WINDOW");
await dev.click('#aiog-content .glucose-range-btn[data-hours="12"]'); await sleep(600);
t.check("basal now shows too, and the 30 h old meal never does", await dev.eval(`(() => { const l = [...document.querySelectorAll("#aiog-content .aiog-mark")].map(m => m.getAttribute("aria-label")); return l.some(x => /Basal/.test(x)) && l.length === 3; })()`));
t.check("no basal triangles any more (basal is its own icon)", await dev.eval(`!document.querySelector("#aiog-content .glu-basal-mark")`));
await clickMark(`#aiog-content .aiog-mark[aria-label*="Basal"]`);
t.check("basal card: 14 u long-acting", /Long-acting\s*14 u/.test(await dev.text("#aiog-content .aiog-ev")));
if (SHOTS) await dev.shot(`${SHOTS}/gm-12h-${sfx}.png`);
t.check("nothing wider than the sheet", await dev.eval(`(() => { const s = document.querySelector(".sheet"); return [...s.querySelectorAll("#aiog-content *")].every(e => e.getBoundingClientRect().right <= s.getBoundingClientRect().right + 1); })()`));
t.check("no JS errors", dev.errors.length === 0, JSON.stringify(dev.errors));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
