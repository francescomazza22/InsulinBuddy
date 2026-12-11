// Insights > Trends > Bolus over time (2.132.0; redrawn 2.133.0): FreeStyle ranges (7/14/30/60/90 days, 6 months, 1 year),
// the average as a headline with the change on the previous period, bars up to 90 days, an area line beyond, tap a day.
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
// 400 days: three meals a day, slowly rising from ~12 u to ~20 u a day, a 1 u correction every 4th day, a 10-day gap
// 55–64 days ago, a basal dose every day (must not count), one big day 9 days ago, and a meal today (left out).
const doseOn = k => Math.round((4 + (400 - k) * (2.7 / 400)) * 2) / 2;
const hist = [];
for (let k = 400; k >= 1; k--) {
  if (k >= 55 && k < 65) continue;
  hist.push(meal(`b${k}`, at(k, 8), { mealDose: doseOn(k) }));
  hist.push(meal(`l${k}`, at(k, 13), { mealDose: doseOn(k), correctionDose: k % 4 === 0 ? 1 : 0 }));
  hist.push(meal(`d${k}`, at(k, 19), { mealDose: k === 9 ? 20 : doseOn(k) }));
  hist.push({ id: `bs${k}`, ts: at(k, 22), entryType: "basal", mealType: "basal", basalDose: 16, items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0 });
}
hist.push(meal("today", at(0, 8), { mealDose: 40 }));
hist.sort((a, b) => b.ts - a.ts);
const day9 = doseOn(9) * 2 + 20;

const blob = stateBlob({ history: hist, settings: { darkMode: dark, darkModeAuto: false } });
const dev = await openDevice(app, { width: W, height: 1400, mobile: W < 1000, dark,
  inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
await dev.tab("history"); await dev.click('#history-segmented [data-seg="trends"]'); await sleep(500);
const info = () => dev.eval(`(() => { const c = document.getElementById("trend-card-bolus");
  const chips = [...c.querySelectorAll("[data-bolusrange]")];
  return { shown: !c.hidden, mode: c.dataset.mode,
    chips: chips.map(b => b.textContent + (b.classList.contains("is-active") ? "*" : "")),
    chipsFit: chips.every(b => b.scrollWidth <= b.clientWidth + 1) && c.querySelector(".bolus-range").scrollWidth <= c.querySelector(".bolus-range").clientWidth + 1,
    num: (c.querySelector(".bolus-sum__num") || {}).textContent, delta: (c.querySelector(".bolus-sum__delta") || {}).textContent || "",
    sub: (c.querySelector(".bolus-sum__sub") || {}).textContent || "",
    barDays: new Set([...c.querySelectorAll(".bolus-trend__bar")].map(b => b.dataset.i)).size,
    corrBars: c.querySelectorAll(".bolus-trend__bar--corr").length, none: c.querySelectorAll(".bolus-trend__none").length,
    dots: c.querySelectorAll(".bolus-trend__dot").length, area: c.querySelectorAll(".bolus-trend__area").length,
    line: c.querySelectorAll(".bolus-trend__line:not(.bolus-trend__line--halo)").length,
    readout: document.getElementById("bolus-readout").textContent, overflow: c.scrollWidth > c.clientWidth + 1,
    afterDose: document.getElementById("trend-card-dose").nextElementSibling === c }; })()`);
const pick = async id => { await dev.click(`#bolus-range [data-bolusrange="${id}"]`); await sleep(250); return info(); };
const shot = async name => { if (!SHOTS) return; await dev.eval(`document.getElementById("trend-card-bolus").scrollIntoView()`); await sleep(250); await dev.shot(`${SHOTS}/bolus-${name}-${W}${dark ? "-dark" : ""}.png`); };

t.section(`BOLUS OVER TIME (${W}px${dark ? ", dark" : ""})`);
let s = await info();
console.log("  ", JSON.stringify({ ...s, readout: undefined }));
t.check("the card shows, right after Daily insulin dose", s.shown && s.afterDose);
t.check("FreeStyle ranges, 14 days by default", s.chips.join("|") === "7d|14d*|30d|60d|90d|6m|1y", s.chips.join("|"));
t.check("the seven range chips fit without clipping", s.chipsFit);
t.check("headline average, change on the previous 14 days", /^\d+(\.\d)?$/.test(s.num) && /% vs the 14 days before|About the same/.test(s.delta), `${s.num} / ${s.delta}`);
t.check("names the highest day", /14 logged days/.test(s.sub) && new RegExp(`highest ${day9} u`).test(s.sub), s.sub);
t.check("14 days: a bar per completed day, corrections stacked on top", s.mode === "bars" && s.barDays === 14 && s.corrBars >= 3, `${s.mode} ${s.barDays} ${s.corrBars}`);
t.check("no average line on 14 days (the bars are the trend)", s.line === 0);
t.check("nothing overflows the card", !s.overflow);
await shot("14d");

t.section("TAP A DAY");
const tapAt = async daysAgo => {
  const p = await dev.eval(`(() => { const svg = document.querySelector("#bolus-chart svg"), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal.width;
    const bars = [...svg.querySelectorAll(".bolus-trend__bar, .bolus-trend__none")]; const n = Math.max(...bars.map(b => +b.dataset.i)) + 1;
    const padL = 28, padR = 10, slot = (vb - padL - padR) / n; const i = n - ${daysAgo};
    return { x: r.left + (padL + slot * (i + 0.5)) * r.width / vb, y: r.top + r.height / 2 }; })()`);
  await dev.eval(`document.querySelector("#bolus-chart .bolus-trend__hit").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: ${p.x}, clientY: ${p.y} }))`);
  await sleep(150);
};
await tapAt(9);
s = await info();
t.check("tapping 9 days ago reads that day", s.readout.includes(`: ${day9} u`), `${s.readout} (expected ${day9})`);
t.check("its bar stays lit, the others dim, with a guide line", await dev.eval(`(() => { const svg = document.querySelector("#bolus-chart svg");
  return svg.classList.contains("has-selection") && svg.querySelectorAll(".bolus-trend__bar.is-selected").length >= 1 && svg.querySelector(".bolus-trend__guide").getAttribute("visibility") === "visible"; })()`));
await shot("14d-tap");
await tapAt(9);
t.check("tapping it again goes back", /^Tap a day/.test((await info()).readout) && !(await dev.eval(`document.querySelector("#bolus-chart svg").classList.contains("has-selection")`)));

t.section("RANGES");
s = await pick("7");
t.check("7 days: seven bars", s.barDays === 7 && s.mode === "bars", `${s.barDays}`);
s = await pick("30");
t.check("30 days: bars and the smoothed 7-day average over them", s.mode === "bars-line" && s.barDays === 30 && s.line === 1, `${s.mode} ${s.barDays} ${s.line}`);
s = await pick("90");
t.check("90 days: the 10-day gap shows as empty days, not zeros", s.barDays === 80 && s.none === 10, `${s.barDays} ${s.none}`);
t.check("…and the average line breaks over it", await dev.eval(`(document.querySelector(".bolus-trend__line--over").getAttribute("d").match(/M/g) || []).length === 2`));
await shot("90d");
s = await pick("182");
t.check("6 months: area under the 7-day average, a faint dot per day", s.mode === "area" && s.dots === 172 && s.area === 2 && s.line === 1, `${s.mode} ${s.dots} ${s.area} ${s.line}`);
t.check("6 months: rising, and the change says so", /^▲/.test(s.delta.trim()), s.delta);
await shot("6m");
s = await pick("365");
t.check("1 year: every logged day of the last 365", s.dots === 355 && s.chips[6] === "1y*", `${s.dots}`);
t.check("basal never counts: the scale stays under 50 u", await dev.eval(`Math.max(...[...document.querySelectorAll("#bolus-chart .trend-chart__axis-label")].map(t => parseFloat(t.textContent)).filter(Number.isFinite)) <= 50`));
await shot("1y");
t.check("the choice is remembered", (await dev.eval(`localStorage.getItem("insulinBuddy.bolusRange")`)) === "365");
await dev.click('#trends-range-segmented [data-range="7"]'); await sleep(400);
t.check("switching the 7/14/30 days above doesn't change it", (await info()).dots === 355);
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0, JSON.stringify(await dev.eval("window.__errs")));
dev.close(); await app.close();
