// Edit Meal sheet laid out the Apple way (2.122.0): result first in big figures, grouped cards with a leading icon per row,
// switches for the options, foods with their icon. The dose shown must be the dose saved. EM_WIDTH (default 390),
// EM_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.EM_WIDTH || 390), dark = process.env.EM_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ settings: { darkMode: dark, darkModeAuto: false } });
const dev = await openDevice(app, { width: W, height: 1500, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
await dev.tab("calculator"); await sleep(300);
await dev.waitFor(`document.getElementById("cc-food-list").children.length > 2`, 6000);
const vis = sel => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`);
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);
async function addFood(idx, grams) {
  await dev.eval(`document.getElementById("cc-food-list").children[${idx}].click()`); await sleep(150);
  await dev.eval(`(() => { const g = document.getElementById("cc-grams"); g.value = "${grams}"; g.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await dev.click("#cc-add-btn"); await sleep(200);
}
await addFood(0, 100); await addFood(1, 60);
await dev.click("#cc-log-btn"); await sleep(600);
let st = await localState(dev);
const e = st.history.find(h => (h.items || []).length === 2);
t.check("a meal with two foods was logged", !!e);
await dev.tab("history"); await sleep(400);
await dev.eval(`document.querySelector('[data-edit="${e.id}"]').click()`); await sleep(600);

t.section(`EDIT MEAL (${tag}): result first, grouped rows`);
const order = await dev.eval(`(() => { const s = document.querySelector(".em-sheet"); const y = sel => s.querySelector(sel).getBoundingClientRect().top; return { sum: y("#em-summary"), kind: y("#em-kind"), meal: y("#em-meal-types"), foods: y("#em-items") }; })()`);
t.check("the result sits above the kind switch, then meal, then foods", order.sum < order.kind && order.kind < order.meal && order.meal < order.foods, JSON.stringify(order));
const sumDose = await txt("#em-sum-dose"), sumCarbs = await txt("#em-sum-carbs");
t.check("the big figures show the dose and carbs with their units", /^\d+\.\d u$/.test(sumDose) && /^\d+(\.\d)? g$/.test(sumCarbs), `${sumDose} | ${sumCarbs}`);
t.check("the big figures match the saved entry", Math.abs(parseFloat(sumDose) - (e.mealDose + e.correctionDose)) < 0.051 && Math.abs(parseFloat(sumCarbs) - e.totalCarbs) < 0.051, `${sumDose} ${sumCarbs} vs ${e.mealDose + e.correctionDose} ${e.totalCarbs}`);
t.check("each food has its icon, name and carbs", await dev.eval(`[...document.querySelectorAll("#em-items .em-item")].length === 2 && [...document.querySelectorAll("#em-items .em-item")].every(r => r.querySelector(".food-tile svg") && /g carbs/.test(r.querySelector(".em-item__sub").textContent))`));
t.check("foods count in the header", (await txt("#em-items-count")) === "2 foods");
t.check("the meal type is a radio group with one picked", await dev.eval(`document.querySelectorAll('#em-meal-types [aria-checked="true"]').length === 1`));
t.check("options are switches", await dev.eval(`!!document.querySelector("#em-guess-row .switch") && !!document.querySelector("#em-sport-row .switch")`));
const rows = await dev.eval(`[...document.querySelectorAll(".em-sheet .em-row, .em-sheet .em-meal")].filter(r => r.getBoundingClientRect().height > 0).map(r => Math.round(r.getBoundingClientRect().height))`);
t.check("every row and chip is at least 44px tall", rows.every(h => h >= 44), JSON.stringify(rows));
const over = await dev.eval(`(() => { const s = document.querySelector(".em-sheet"); return s.scrollWidth - s.clientWidth; })()`);
t.check("nothing sticks out sideways", over <= 1, `${over}px`);
if (SHOTS) await dev.shot(`${SHOTS}/edit-meal-${tag}.png`);

t.section("changing an amount updates its row and the big figures, keyboard kept");
await dev.eval(`(() => { const i = document.querySelector(".em-grams-input"); i.focus(); i.value = "200"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
t.check("the field keeps focus", await dev.eval(`document.activeElement && document.activeElement.classList.contains("em-grams-input")`));
const sumDose2 = await txt("#em-sum-dose");
t.check("the dose figure changed", sumDose2 !== sumDose, `${sumDose} -> ${sumDose2}`);
await dev.click("#em-save"); await sleep(500);
st = await localState(dev);
const after = st.history.find(h => h.id === e.id);
t.check("saved dose = the big figure", Math.abs((after.mealDose + after.correctionDose) - parseFloat(sumDose2)) < 0.051, `${after.mealDose + after.correctionDose} vs ${sumDose2}`);

t.section("kinds: treated low and correction");
await dev.eval(`document.querySelector('[data-edit="${e.id}"]').click()`); await sleep(500);
await dev.click('#em-kind [data-kind="low"]'); await sleep(150);
t.check("a treated low says no insulin", (await txt("#em-sum-dose-lbl")) === "no insulin" && !(await vis("#em-ratio-card")) && !(await vis("#em-dose-group")));
if (SHOTS) await dev.shot(`${SHOTS}/edit-meal-low-${tag}.png`);
await dev.click('#em-kind [data-kind="correction"]'); await sleep(150);
t.check("a correction hides the meal and shows its dose box", !(await vis("#em-meal-part")) && (await vis("#em-corr-field")) && (await txt("#em-sum-carbs-lbl")) === "no food");
if (SHOTS) await dev.shot(`${SHOTS}/edit-meal-corr-${tag}.png`);
await dev.click("#em-cancel"); await sleep(300);

dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
