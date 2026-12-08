// Insights and Glucose tab look (2.122.0): cards lead with their main message, no dot-strings, readable at every width.
// IL_WIDTH (default 390), IL_DARK=1, SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const be = createBackend();
const app = await startApp(DIR, be, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const MIN = 60000, H = 3600000, DAY = 86400000;
const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
const base = midnight.getTime() - 10 * DAY;
const at = (d, h, m = 0) => base + d * DAY + h * H + m * MIN;
// meals: lunch (12:00) and evening (19:00) on days 0-8, a correction on day 3 at 15:30, a sport meal on day 6
const meal = (id, ts, over = {}) => ({ id, ts, mealType: "lunch", periodName: "lunch", items: [{ refType: "food", refId: "s1", name: "Pane comune", grams: 80, carbsPer100g: 65, kcalPer100g: 300, carbs: 52, kcal: 240 }], totalCarbs: 52, totalKcal: 240, mealDose: 5, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "Lunch", ratioValue: 10, ...over });
const history = [];
for (let d = 0; d <= 8; d++) { history.push(meal("l" + d, at(d, 12))); if (d !== 3) history.push(meal("e" + d, at(d, 19), { ratioLabel: "Evening", ratioValue: 15, mealType: "dinner" })); }
history.push({ id: "c3", ts: at(3, 15, 30), mealType: "correction", items: [], totalCarbs: 0, mealDose: 0, correctionDose: 2, noInsulin: false, ratioLabel: "", ratioValue: null });
history.push(meal("sp", at(6, 16), { ratioLabel: "Sport", ratioValue: 18 }));
// readings every 5 min: baseline 110, +60 over the first hour after a meal, gently back down; correction day drops 100
const mealTimes = history.filter(h => h.totalCarbs > 0).map(h => h.ts);
const entries = [];
for (let tt = base; tt < midnight.getTime(); tt += 5 * MIN) {
  let g = 110;
  for (const mt of mealTimes) { const m = (tt - mt) / MIN; if (m >= 0 && m < 240) g += 60 * Math.sin((Math.PI * m) / 240); }
  const cm = (tt - at(3, 15, 30)) / MIN; if (cm >= 0 && cm < 200) g = 210 - (cm / 180) * 100;
  entries.push({ sgv: Math.round(g), date: tt, direction: "Flat" });
}
be.glucose = entriesToGlucoseRows(entries, "user-1");
be.row = { user_id: "user-1", data: stateBlob({ history, settings: { nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456", activityRatios: [{ id: "x", name: "Sport", color: "#8B5CF6", ratio: 18 }], timeRatios: [{ id: "a", name: "Lunch", color: "#D6A419", ratio: 10, start: "11:00", end: "15:00" }, { id: "b", name: "Evening", color: "#6366F1", ratio: 15, start: "15:00", end: "23:30" }] } }), updated_at: be.stamp() };
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.IL_WIDTH || 390), dark = process.env.IL_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
be.row.data = stateBlob({ history, settings: { darkMode: dark, darkModeAuto: false, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456", activityRatios: [{ id: "x", name: "Sport", color: "#8B5CF6", ratio: 18 }], timeRatios: [{ id: "a", name: "Lunch", color: "#D6A419", ratio: 10, start: "11:00", end: "15:00" }, { id: "b", name: "Evening", color: "#6366F1", ratio: 15, start: "15:00", end: "23:30" }] } });
const dev = await openDevice(app, { width: W, height: 4200, mobile: W < 1000, dark, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2000 });
await dev.tab("history"); await dev.click('[data-seg="trends"]');
await dev.click('[data-range="30"]');
await dev.waitFor(`document.querySelectorAll("#trend-insights .ins-card").length >= 3`, 40000, 300);
await sleep(500);
t.section(`INSIGHTS (${tag})`);
const cards = await dev.eval(`[...document.querySelectorAll("#trend-insights .ins-card")].map(c => ({ t: c.querySelector(".panel-card__title").textContent, lead: (c.querySelector(".ins-lead") || {}).textContent || "", dots: (c.textContent.match(/ · /g) || []).length }))`);
t.check("every card leads with its main message", cards.every(c => c.lead.trim().length > 0), JSON.stringify(cards.filter(c => !c.lead)));
t.check("no ' · ' strings left in the cards", cards.every(c => c.dots === 0), JSON.stringify(cards.filter(c => c.dots)));
const over = await dev.eval(`[...document.querySelectorAll("#trend-insights .ins-card")].filter(c => c.scrollWidth > c.clientWidth + 1).length`);
t.check("nothing sticks out of a card", over === 0, String(over));
if (SHOTS) { await dev.eval(`document.getElementById("trend-insights").scrollIntoView()`); await sleep(300); await dev.shot(`${SHOTS}/insights-${tag}.png`); }
await dev.click('[data-seg="glucose"]'); await sleep(1500);
await dev.eval(`window.scrollTo(0, 0)`); await sleep(300);
if (SHOTS) await dev.shot(`${SHOTS}/glucose-tab-${tag}.png`);
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
