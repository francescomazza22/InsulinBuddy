// 2.154.0: No insulin (not for a low), the alcohol reminder, Before my lows and Background insulin.
// Env: LD_WIDTH (390), LD_DARK=1, SHOTS=<dir>.
import { createBackend, startApp, openDevice, fakeSupabaseSource, makeChecker } from "./harness.js";
import { stateBlob, localState } from "./helpers.js";
import { entriesToGlucoseRows } from "../../js/nightscout.js";
const DIR = new URL("../..", import.meta.url).pathname, t = makeChecker(), sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Number(process.env.LD_WIDTH || 390), dark = process.env.LD_DARK === "1", SHOTS = process.env.SHOTS, tag = `${W}${dark ? "-dark" : ""}`;
const MIN = 60000, H = 3600000, D = 24 * H;
const mid = new Date(); mid.setHours(0, 0, 0, 0);
const at = (d, h) => { const x = new Date(mid); x.setDate(x.getDate() - d); return x.getTime() + h * H; };   // d days ago
const gin = { id: "gin", name: "Gin & tonic (normal)", category: "beverages", carbs: 8, kcal: 80, unitBased: true, unitLabel: "glass", gramsPerUnit: 245, usageCount: 99 };
const bread = { id: "bread", name: "Pane comune", category: "grains", carbs: 65, kcal: 270, usageCount: 5 };
const it = f => ({ refType: "food", refId: f.id, name: f.name, grams: 80, carbsPer100g: f.carbs, kcalPer100g: f.kcal, carbs: 40, kcal: 150 });
const meal = (id, ts, o = {}) => ({ id, ts, mealType: "lunch", periodName: "lunch", items: [it(bread)], totalCarbs: 40, totalKcal: 150, mealDose: 4, correctionDose: 0, noInsulin: false, glucose: null, ratioLabel: "Lunch", ratioValue: 10, ...o });
const history = [], dips = [];
for (let d = 25; d >= 1; d--) {
  const lan = d <= 10;
  for (const [h, slot, u] of [[7, "am", 10], [22, "pm", d % 2 ? 18 : 20]]) history.push({ id: `b${d}${slot}`, ts: at(d, h), entryType: "basal", mealType: "basal", basalDose: u, basalSlot: slot, items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0, basalInsulin: lan ? "lantus" : "levemir", basalPerDay: 2 });
  history.push(meal(`m${d}`, at(d, 12), d % 5 ? {} : { correctionDose: 1 }));
  if (d % 3 === 0) { history.push({ id: `a${d}`, ts: at(d, 17), entryType: "activity", mealType: "activity", activityType: "cycle", activityName: "", durationMin: 40, intensity: "moderate", note: "", items: [], totalCarbs: 0, mealDose: 0, correctionDose: 0 }); dips.push(at(d, 19)); }
  if (d % 4 === 0) dips.push(at(d, 14));
  if (!lan && d % 2) dips.push(at(d, 3));
}
const entries = [];
for (let x = at(25, 0); x < Date.now(); x += 5 * MIN) entries.push({ sgv: dips.some(q => x >= q && x < q + 25 * MIN) ? 58 : 125, date: x, direction: "Flat" });
const be = createBackend(); be.glucose = entriesToGlucoseRows(entries, "user-1");
be.row = { user_id: "user-1", data: stateBlob({ history: history.reverse(), library: [gin, bread], settings: { darkMode: dark, darkModeAuto: false, nightscoutUrl: "https://demo.ns.example.com/?token=tok-abcdef-123456", basalPlan: { insulin: "lantus", perDay: 2, onceSlot: "pm", customName: "", legacyInsulin: "levemir" }, timeRatios: [{ id: "a", name: "Lunch", color: "#D6A419", ratio: 10, start: "00:00", end: "23:59" }] } }), updated_at: be.stamp() };
const app = await startApp(DIR, be, { "foods_data.js": "var SEED_FOODS = [];", "manifest.json": "{}" });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 1000, dark, inject: fakeSupabaseSource({ userId: "user-1" }), wait: 2500 });
const js = x => dev.eval(x), txt = s => js(`((document.querySelector(${JSON.stringify(s)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);
const on = s => js(`document.querySelector(${JSON.stringify(s)}).classList.contains("is-active")`), hid = s => js(`document.querySelector(${JSON.stringify(s)}).hidden`);
const shot = async x => { if (SHOTS) { await sleep(300); await dev.shot(`${SHOTS}/ld-${x}-${tag}.png`); } };
const tap = async s => { await js(`document.querySelector(${JSON.stringify(s)}).click()`); await sleep(200); };

t.section(`CALCULATOR (${tag}): No insulin`);
await dev.tab("calculator"); await dev.waitFor(`document.getElementById("cc-food-list").children.length > 1`, 8000);
await js(`[...document.getElementById("cc-food-list").children].find(x => /Gin/.test(x.textContent)).click()`); await sleep(200);
await js(`(() => { const g = document.getElementById("cc-grams"); g.value = "1"; g.dispatchEvent(new Event("input", { bubbles: true })); })()`); await tap("#cc-add-btn");
const dose = Number(await txt("#cc-dose-number")); t.check("the drink has a dose to begin with", dose > 0, String(dose));
await tap("#cc-mode-btn"); await shot("modes");
t.check("four buttons in tidy rows, none cut off", await js(`(() => { const b = [...document.querySelectorAll("#cc-mode-controls .pill-btn")].filter(x => !x.hidden); return b.length === 4 && new Set(b.map(x => Math.round(x.getBoundingClientRect().top))).size === ${W < 460 ? 2 : 1} && b.every(x => { const g = document.createRange(); g.selectNodeContents(x); const q = g.getBoundingClientRect(), o = x.getBoundingClientRect(); return q.left >= o.left - 1 && q.right <= o.right + 1 && q.top >= o.top - 1 && q.bottom <= o.bottom + 1; }); })()`));
await tap("#cc-plain-no-insulin-toggle");
t.check("dose is 0 and the chip says No insulin", Number(await txt("#cc-dose-number")) === 0 && (await txt("#cc-mode-label")) === "No insulin");
t.check("no quick carbs or usual low amount", (await hid("#quick-carb-row")) && (await hid("#quick-carb-usual")));
t.check("the button says so", /no insulin/.test(await txt("#cc-log-btn")), await txt("#cc-log-btn")); await shot("noins");
await tap("#cc-no-insulin-toggle");
t.check("tapping Treating a low swaps, still 0 u", (await on("#cc-no-insulin-toggle")) && !(await on("#cc-plain-no-insulin-toggle")) && Number(await txt("#cc-dose-number")) === 0);
await tap("#cc-plain-no-insulin-toggle");
t.check("and back, still 0 u", (await on("#cc-plain-no-insulin-toggle")) && !(await on("#cc-no-insulin-toggle")) && Number(await txt("#cc-dose-number")) === 0);
await tap("#cc-plain-no-insulin-toggle");
t.check("off: the dose is back", Number(await txt("#cc-dose-number")) === dose && !(await on("#cc-plain-no-insulin-toggle")));
await tap("#cc-plain-no-insulin-toggle"); await tap("#cc-correction-toggle");
t.check("Correction switches it off", !(await on("#cc-plain-no-insulin-toggle"))); await tap("#cc-correction-toggle");
await tap("#cc-plain-no-insulin-toggle");
await dev.go("index.html", 2500); await dev.tab("calculator"); await sleep(400);
t.check("kept when the app reopens", (await txt("#cc-mode-label")) === "No insulin" && Number(await txt("#cc-dose-number")) === 0);

t.section("LOG and the alcohol reminder");
t.check("no reminder yet", await hid("#cc-alcohol-note"));
await dev.click("#cc-log-btn"); await sleep(600);
if (await js(`!!document.querySelector(".sheet [data-meal]")`)) { await tap(".sheet [data-meal]"); await sleep(500); }
let e = (await localState(dev)).history.find(x => (x.items || []).some(i => i.refId === "gin"));
t.check("saved with no insulin, not a low", !!e && e.noInsulin === true && e.notLow === true && e.mealDose === 0, JSON.stringify(e || null).slice(0, 200));
t.check("next meal starts as Meal", (await txt("#cc-mode-label")) === "Meal");
t.check("the reminder names the drink", /Gin & tonic/.test(await txt("#cc-alcohol-note")) && !(await hid("#cc-alcohol-note"))); await shot("alcohol");
await tap("[data-alcohol-dismiss]"); t.check("Dismiss hides it", await hid("#cc-alcohol-note"));
await dev.go("index.html", 2500); await dev.tab("calculator"); t.check("and it stays hidden", await hid("#cc-alcohol-note"));

t.section("EDIT: low or not");
await dev.tab("history"); await dev.click('[data-seg="log"]').catch(() => {}); await sleep(500);
t.check("the log says No insulin", await js(`[...document.querySelectorAll(".history-entry--meal .dose-pill--none")].length === 1`)); await shot("log");
await js(`(() => { const r = document.querySelector('.history-entry[data-id="${e.id}"]'); const b = r.querySelector('[data-edit], .history-entry__edit') || [...r.querySelectorAll("button")].find(x => /edit/i.test(x.textContent + (x.getAttribute("aria-label") || ""))); b.click(); })()`); await sleep(500);
t.check("Treating a low is off", (await js(`document.getElementById("em-forlow").checked`)) === false && !(await hid("#em-forlow-row"))); await shot("edit");
await tap("#em-forlow"); t.check("the preview follows", /treating a low/.test(await txt("#em-preview")));
await tap("#em-save"); await sleep(400);
e = (await localState(dev)).history.find(x => x.id === e.id); t.check("saved as a treated low, still no insulin", e.noInsulin === true && !("notLow" in e) && e.mealDose === 0);

t.section("TRENDS: Before my lows and Background insulin");
await dev.click('[data-seg="trends"]'); await dev.click('[data-range="30"]');
await dev.waitFor(`/Before my lows/.test((document.getElementById("trend-insights") || {}).textContent || "")`, 40000, 300);
const card = title => js(`(() => { const c = [...document.querySelectorAll("#trend-insights .ins-card")].find(x => x.querySelector(".panel-card__title").textContent === ${JSON.stringify(title)}); return c ? c.textContent.replace(/\\s+/g, " ") : ""; })()`);
const lows = await card("Before my lows"), bas = await card("Background insulin"), ov = await card("Overnight (00:00–06:00)");
t.check("counts the lows", new RegExp(`${dips.length} lows`).test(lows), `${dips.length}: ${lows.slice(0, 260)}`);
t.check("groups, rates and times of day", /Bolus only/.test(lows) && /for every 24 h/.test(lows) && /Night/.test(lows));
t.check("Levemir and Lantus side by side", /Levemir twice a day/.test(bas) && /Lantus twice a day/.test(bas) && /before/.test(bas), bas.slice(0, 300));
t.check("Overnight compares nights by basal dose (it never saw the doses)", /Basal 18 u/.test(ov) && /Basal 20 u/.test(ov), ov.slice(0, 300));
for (const [n, k] of [["Before my lows", "lows"], ["Background insulin", "basal"]]) {
  await js(`[...document.querySelectorAll("#trend-insights .ins-card")].find(x => x.querySelector(".panel-card__title").textContent === ${JSON.stringify(n)}).scrollIntoView({ block: "start" }); window.scrollBy(0, -80)`); await shot(k);
}
await tap(".low-list summary"); t.check("Latest lows opens", await js(`document.querySelector(".low-list").open && document.querySelectorAll(".low-list li").length === 10`));
t.check("nothing wider than its card", await js(`[...document.querySelectorAll("#trend-insights .ins-card")].every(c => c.scrollWidth <= c.clientWidth + 1)`));
await dev.click('[data-seg="glucose"]'); await sleep(800);
await js(`(document.querySelector('[data-glucose-range="30"]') || document.body).click()`); await js(`document.getElementById("btn-generate-report").click()`);
await dev.waitFor(`/Patterns/.test(document.getElementById("report-content").textContent)`, 30000, 300);
t.check("the full report has the lows table", /What came before each low/.test(await txt("#report-content")));
t.check("no JS errors", (await js("window.__errs.length")) === 0 && dev.errors.length === 0, JSON.stringify(await js("window.__errs")) + dev.errors.join("|"));
dev.close(); await app.close(); process.exit(t.summary() ? 0 : 1);
