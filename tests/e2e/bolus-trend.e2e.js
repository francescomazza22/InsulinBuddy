// Insights > Trends > Bolus over time (2.132.0): a dot per logged day, the 7-day average, its own range chips, tap a day.
// BT_WIDTH (default 390), BT_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, meal } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.BT_WIDTH || 390), dark = process.env.BT_DARK === "1";
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });

const d = new Date(); const at = (daysAgo, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysAgo, h, 0).getTime();
// 200 days: three meals a day, slowly rising from ~12 u to ~20 u a day, a correction every 4th day, a 10-day gap 60 days ago,
// a basal dose every day (must not count) and one big day 30 days ago.
const hist = [];
for (let k = 200; k >= 1; k--) {
  if (k >= 55 && k < 65) continue;
  const base = 4 + (200 - k) * (2.7 / 200);
  hist.push(meal(`b${k}`, at(k, 8), { mealDose: Math.round(base * 2) / 2 }));
  hist.push(meal(`l${k}`, at(k, 13), { mealDose: Math.round(base * 2) / 2, correctionDose: k % 4 === 0 ? 1 : 0 }));
  hist.push(meal(`d${k}`, at(k, 19), { mealDose: k === 30 ? 20 : Math.round(base * 2) / 2 }));
  hist.push({ id: `bs${k}`, ts: at(k, 22), entryType: "basal", mealType: "basal", basalDose: 16, items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0 });
}
hist.push(meal("today", at(0, 8), { mealDose: 40 }));
hist.sort((a, b) => b.ts - a.ts);
const day30 = (() => { const k = 30, base = 4 + (200 - k) * (2.7 / 200), r = Math.round(base * 2) / 2; return r * 2 + 20 + (k % 4 === 0 ? 1 : 0); })();

const blob = stateBlob({ history: hist, settings: { darkMode: dark, darkModeAuto: false } });
const dev = await openDevice(app, { width: W, height: 1400, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
await dev.tab("history"); await dev.click('#history-segmented [data-seg="trends"]'); await sleep(500);
const info = () => dev.eval(`(() => { const c = document.getElementById("trend-card-bolus"); return { shown: !c.hidden,
  chips: [...c.querySelectorAll("[data-bolusrange]")].map(b => b.textContent + (b.classList.contains("is-active") ? "*" : "")),
  dots: c.querySelectorAll(".bolus-trend__dot").length, line: !!c.querySelector(".bolus-trend__line"), avg: !!c.querySelector(".bolus-trend__avg"),
  segments: ((c.querySelector(".bolus-trend__line") || { getAttribute: () => "" }).getAttribute("d").match(/M/g) || []).length,
  readout: document.getElementById("bolus-readout").textContent, overflow: c.scrollWidth > c.clientWidth + 1,
  afterDose: document.getElementById("trend-card-dose").nextElementSibling === c }; })()`);

t.section(`BOLUS OVER TIME (${W}px${dark ? ", dark" : ""})`);
let s = await info();
console.log("  ", JSON.stringify(s));
t.check("the card shows, right after Daily insulin dose", s.shown && s.afterDose);
t.check("range chips, 3 months picked by default", s.chips.join("|") === "3 months*|6 months|1 year|All", s.chips.join("|"));
t.check("3 months: one dot per logged day (89 past days, 10 of them a gap), today left out", s.dots === 79, String(s.dots));
t.check("7-day average line and the period's average", s.line && s.avg);
t.check("the line breaks over the 10-day gap", s.segments === 2, String(s.segments));
t.check("readout gives the average and says it's rising", /^Avg \d+(\.\d)? u \/ day over 79 logged days; the last week averages .* more than at the start/.test(s.readout), s.readout);
t.check("nothing overflows the card", !s.overflow);
if (SHOTS) { await dev.eval(`document.getElementById("trend-card-bolus").scrollIntoView()`); await sleep(300); await dev.shot(`${SHOTS}/bolus-trend-${W}${dark ? "-dark" : ""}.png`); }

t.section("TAP A DAY");
const tap = await dev.eval(`(() => { const svg = document.querySelector("#bolus-chart svg"), g = JSON.parse(document.getElementById("bolus-chart").dataset.geo), r = svg.getBoundingClientRect();
  const key = new Date(${at(30, 0)}).setHours(0,0,0,0); const vx = g.padL + ((key - g.from) / (g.to - g.from)) * g.plotW;
  return { x: r.left + vx * r.width / svg.viewBox.baseVal.width, y: r.top + r.height / 2 }; })()`);
await dev.eval(`document.querySelector("#bolus-chart .bolus-trend__hit").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: ${tap.x}, clientY: ${tap.y} }))`); await sleep(150);
s = await info();
t.check("tapping 30 days ago reads that day, with its meal + correction split", s.readout.includes(`: ${day30} u`) && /7-day average/.test(s.readout), `${s.readout} (expected ${day30})`);
t.check("a marker sits on the day", await dev.eval(`(() => { const c = document.querySelector(".bolus-trend__sel"); return c.getAttribute("visibility") === "visible" && +c.getAttribute("cx") > 0; })()`));
await dev.eval(`document.querySelector("#bolus-chart .bolus-trend__hit").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: ${tap.x}, clientY: ${tap.y} }))`); await sleep(150);
t.check("tapping it again goes back to the summary, marker hidden", /^Avg /.test((await info()).readout) && (await dev.eval(`document.querySelector(".bolus-trend__sel").getAttribute("visibility")`)) === "hidden");

t.section("RANGES");
await dev.click('#bolus-range [data-bolusrange="all"]'); await sleep(300);
s = await info();
t.check("All: every logged day since the first meal (190)", s.dots === 190 && s.chips[3] === "All*", `${s.dots} ${s.chips}`);
t.check("basal never counts: no day reaches the basal-inflated total", await dev.eval(`(() => { const g = JSON.parse(document.getElementById("bolus-chart").dataset.geo); return g.top <= 50; })()`));
t.check("the choice is remembered", (await dev.eval(`localStorage.getItem("insulinBuddy.bolusRange")`)) === "all");
await dev.click('#trends-range-segmented [data-range="7"]'); await sleep(400);
t.check("switching the 7/14/30 days above doesn't change it", (await info()).dots === 190);
if (SHOTS) { await dev.eval(`document.getElementById("trend-card-bolus").scrollIntoView()`); await sleep(300); await dev.shot(`${SHOTS}/bolus-trend-all-${W}${dark ? "-dark" : ""}.png`); }
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
