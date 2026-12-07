// Foods that replace a meal extra (2.111.0; 2.118.0 picked from a list). Francesco: "if lunch is pasta there's no
// mozzarella"; then "there's no list, I can't just type anything". NW_WIDTH (default 390), NW_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.NW_WIDTH || 390), dark = process.env.NW_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const now = Date.now(), MIN = 60000, DAYMS = 86400000;
const food = (id, name, category, carbs, kcal, usageCount) => ({ id, name, category, carbs, kcal, protein: null, fat: null, salt: null, gi: null, notes: "", favorite: false, usageCount });
const library = [food("pasta", "Pasta di semola", "grains", 70, 350, 30), food("pane", "Pane comune", "grains", 65, 270, 20), food("tort", "Tortelloni sainsbury", "grains", 40, 280, 4), food("banana", "Banana", "fruits", 20, 89, 25), food("riso", "Riso", "grains", 78, 360, 3)];
const it = (id, grams = 100) => { const f = library.find(x => x.id === id); return { refType: "food", refId: id, name: f.name, grams, carbs: f.carbs * grams / 100, kcal: f.kcal * grams / 100 }; };
const lunch = (id, ts, items) => ({ id, ts, mealType: "lunch", items, totalCarbs: items.reduce((s, i) => s + i.carbs, 0), totalKcal: items.reduce((s, i) => s + i.kcal, 0), mealDose: 5, correctionDose: 0, noInsulin: false, ratioLabel: "Lunch", ratioValue: 10 });
const history = [lunch("l-today", now - 5 * MIN, [it("pasta"), it("banana", 150)]), lunch("l-1", now - 2 * DAYMS, [it("pane"), it("banana", 150)]), lunch("l-2", now - 3 * DAYMS, [it("pasta")]), lunch("l-3", now - 4 * DAYMS, [it("pasta")])];
const calories = { sex: "male", birthYear: 1985, heightCm: 180, weightKg: 75, lifeFactor: 1.3, eatingOutKcal: null, eatingOutMultiplier: null, extras: [
  { id: "mozz", name: "Mozzarella o Burrata", unit: "Porzione", kcalPerUnit: 286, perDay: 1, meals: ["lunch"], days: [] },
  { id: "oil", name: "Olive oil", unit: "tbsp", kcalPerUnit: 119, perDay: 2, meals: [], days: [] }] };
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ history, library, settings: { darkMode: dark, darkModeAuto: false, calories } });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
const mozzRow = () => dev.eval(`(() => { const s = document.querySelector(".day-kcal-sheet"); const r = s && [...s.querySelectorAll(".dc-row")].find(x => /Mozzarella/.test(x.querySelector(".dc-row__label").textContent)); return r ? { sub: r.querySelector(".dc-row__sub").textContent, kcal: r.querySelector(".dc-row__kcal").textContent } : null; })()`);
const closeSheet = () => dev.eval(`(() => { const b = document.querySelector("#dc-close"); if (b) b.click(); })()`);
const saved = async () => (await localState(dev)).settings.calories.extras.find(x => x.id === "mozz");
const box = sel => `document.querySelector('#cal-extras [data-xid="mozz"] ${sel}')`;

t.section(`BEFORE (${tag}): nothing chosen, the mozzarella counts with today's pasta lunch`);
await dev.tab("calculator"); await sleep(400);
await dev.click("#cc-day-kcal"); await sleep(500);
let m = await mozzRow();
t.check("counted, 286 kcal", m && m.kcal === "286", JSON.stringify(m));
await closeSheet(); await sleep(300);

t.section("SETTINGS: no text box; a button opens a list of his foods to tick");
await dev.tab("settings"); await sleep(300);
await dev.click('#settings-segmented [data-seg="calories"]'); await sleep(400);
await dev.click('#cal-extras [data-xid="mozz"] [data-xtoggle]'); await sleep(300);
const b0 = await dev.eval(`(() => { const b = ${box("[data-xnot-box]")}; return { shown: !b.hidden && b.getBoundingClientRect().height > 0, inputs: b.querySelectorAll("input").length, btn: b.querySelector("[data-xnot-pick]").textContent.trim() }; })()`);
t.check("the row shows with no text field and a Choose foods button", b0.shown && b0.inputs === 0 && b0.btn === "Choose foods", JSON.stringify(b0));
if (SHOTS) { await dev.eval(`${box("[data-xnot-box]")}.scrollIntoView({ block: "center" })`); await dev.shot(`${SHOTS}/notwith-empty-${tag}.png`); }
await dev.eval(`${box("[data-xnot-pick]")}.click()`); await sleep(500);
const list = await dev.eval(`(() => { const s = document.querySelector(".nw-sheet"); if (!s) return null; const heads = [...s.querySelectorAll(".nw-list__head")].map(h => h.textContent); const rows = [...s.querySelectorAll("[data-nw]")].map(r => r.dataset.nw); return { title: s.querySelector("#nw-title").textContent, heads, rows, tiles: s.querySelectorAll(".nw-row .food-tile").length }; })()`);
t.check("the list opens: Usual at lunch first (pasta, banana, pane), then all foods", list && list.title === "Not with Mozzarella o Burrata" && list.heads[0] === "Usual at lunch" && list.rows.slice(0, 3).join() === "food:pasta,food:banana,food:pane" && list.rows.includes("food:riso"), JSON.stringify(list));
t.check("every row has its food tile", list && list.tiles === list.rows.length);
await dev.eval(`document.querySelector('.nw-sheet [data-nw="food:pasta"]').click()`); await sleep(150);
await dev.eval(`(() => { const i = document.getElementById("nw-search"); i.value = "tortel"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(200);
const found = await dev.eval(`[...document.querySelectorAll(".nw-sheet [data-nw]")].map(r => r.dataset.nw)`);
t.check("search narrows the list", found.join() === "food:tort", JSON.stringify(found));
await dev.eval(`document.querySelector('.nw-sheet [data-nw="food:tort"]').click()`); await sleep(150);
t.check("Save shows how many are ticked", (await dev.eval(`document.getElementById("nw-save").textContent`)) === "Save (2)");
if (SHOTS) { await dev.eval(`(() => { const i = document.getElementById("nw-search"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(200); await dev.shot(`${SHOTS}/notwith-list-${tag}.png`); }
await dev.click("#nw-save"); await sleep(500);
let x = await saved();
t.check("saved as library foods", JSON.stringify(x.notWithFoods) === JSON.stringify([{ key: "food:pasta", name: "Pasta di semola" }, { key: "food:tort", name: "Tortelloni sainsbury" }]), JSON.stringify(x));
const chips = await dev.eval(`(() => { const b = ${box("[data-xnot-box]")}; return { chips: [...b.querySelectorAll(".nw-chip")].map(c => c.textContent.trim()), tiles: b.querySelectorAll(".nw-chip .food-tile").length, btn: b.querySelector("[data-xnot-pick]").textContent.trim() }; })()`);
t.check("chips with tiles, and the button says Change foods", chips.chips.join("|") === "Pasta di semola|Tortelloni sainsbury" && chips.tiles === 2 && chips.btn === "Change foods", JSON.stringify(chips));
const sum = await dev.eval(`${box(".cal-extra__sum-when")}.textContent`);
t.check("the summary line shows it without opening", /not with Pasta di semola \+1/.test(sum), sum);
const fit = await dev.eval(`(() => { const card = document.querySelector('#cal-extras [data-xid="mozz"]').getBoundingClientRect(); return [...document.querySelectorAll('#cal-extras [data-xid="mozz"] .nw-chip, #cal-extras [data-xid="mozz"] [data-xnot-pick]')].every(c => c.getBoundingClientRect().right <= card.right + 1); })()`);
t.check("chips and button stay inside the card", fit);
if (SHOTS) { await dev.eval(`${box("[data-xnot-box]")}.scrollIntoView({ block: "center" })`); await dev.shot(`${SHOTS}/notwith-chips-${tag}.png`); }
await dev.eval(`${box('[data-xnot-del-key="food:tort"]')}.click()`); await sleep(300);
x = await saved();
t.check("x on a chip removes it", JSON.stringify(x.notWithFoods.map(f => f.key)) === '["food:pasta"]');
await dev.click('#cal-extras [data-xid="oil"] [data-xtoggle]'); await sleep(300);
t.check("an every-meal extra has no Not with row", await dev.eval(`document.querySelector('#cal-extras [data-xid="oil"] [data-xnot-box]').hidden`));

t.section("TODAY: the pasta lunch leaves the mozzarella out, and says why");
await dev.tab("calculator"); await sleep(400);
await dev.click("#cc-day-kcal"); await sleep(500);
m = await mozzRow();
t.check("not counted: — and 'left out: lunch had Pasta di semola'", m && m.kcal === "—" && /left out: lunch had Pasta di semola/.test(m.sub), JSON.stringify(m));
await dev.click("#dc-extras"); await sleep(500);
const dxSub = await dev.eval(`(() => { const r = document.querySelector('.dx-row[data-xid="mozz"]'); return r ? r.querySelector(".dx-row__sub").textContent : ""; })()`);
t.check("Today's extras says the same", /left out: lunch had Pasta di semola/.test(dxSub), dxSub);

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
