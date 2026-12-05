// Foods that replace a meal extra (2.111.0). Francesco: "if lunch is pasta there's no mozzarella", so the mozzarella
// shouldn't be counted that day. NW_WIDTH (default 390), NW_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.NW_WIDTH || 390), dark = process.env.NW_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const now = Date.now(), MIN = 60000;
const lunch = (id, ts, foods) => ({ id, ts, mealType: "lunch", items: foods.map(name => ({ name, grams: 100, carbs: 50, kcal: 300 })), totalCarbs: 50 * foods.length, totalKcal: 300 * foods.length, mealDose: 5, correctionDose: 0, noInsulin: false, ratioLabel: "Lunch", ratioValue: 10 });
const history = [lunch("l-today", now - 5 * MIN, ["Pasta di semola", "Banana"]), lunch("l-old1", now - 2 * 86400000, ["Pane comune"]), lunch("l-old2", now - 3 * 86400000, ["Pasta di semola"])];
const calories = { sex: "male", birthYear: 1985, heightCm: 180, weightKg: 75, lifeFactor: 1.3, eatingOutKcal: null, eatingOutMultiplier: null, extras: [
  { id: "mozz", name: "Mozzarella o Burrata", unit: "Porzione", kcalPerUnit: 286, perDay: 1, meals: ["lunch"], days: [] },
  { id: "oil", name: "Olive oil", unit: "tbsp", kcalPerUnit: 119, perDay: 2, meals: [], days: [] }] };
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ history, settings: { darkMode: dark, darkModeAuto: false, calories } });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);
const mozzRow = () => dev.eval(`(() => { const s = document.querySelector(".day-kcal-sheet"); const r = s && [...s.querySelectorAll(".dc-row")].find(x => /Mozzarella/.test(x.querySelector(".dc-row__label").textContent)); return r ? { sub: r.querySelector(".dc-row__sub").textContent, kcal: r.querySelector(".dc-row__kcal").textContent } : null; })()`);
const closeSheet = () => dev.eval(`(() => { const b = document.querySelector("#dc-close"); if (b) b.click(); })()`);

t.section(`BEFORE (${tag}): with no foods set, the mozzarella counts with today's pasta lunch`);
await dev.tab("calculator"); await sleep(400);
await dev.click("#cc-day-kcal"); await sleep(500);
let m = await mozzRow();
t.check("counted, 286 kcal", m && m.kcal === "286", JSON.stringify(m));
await closeSheet(); await sleep(300);

t.section("SETTINGS: Not with, with suggestions from his lunches");
await dev.tab("settings"); await sleep(300);
await dev.click('#settings-segmented [data-seg="calories"]'); await sleep(400);
await dev.click('#cal-extras [data-xid="mozz"] [data-xtoggle]'); await sleep(300);
const box = await dev.eval(`(() => { const b = document.querySelector('#cal-extras [data-xid="mozz"] [data-xnot-box]'); return { shown: !b.hidden && b.getBoundingClientRect().height > 0, sug: [...b.querySelectorAll("[data-xnot-sug]")].map(x => x.dataset.xnotSug), none: !!b.querySelector(".cal-extra__not-none") }; })()`);
t.check("the row shows, empty, with his lunch foods as suggestions (pasta first)", box.shown && box.none && box.sug[0] === "Pasta di semola", JSON.stringify(box));
await dev.click('#cal-extras [data-xid="oil"] [data-xtoggle]'); await sleep(300);
t.check("an every-meal extra has no Not with row", await dev.eval(`document.querySelector('#cal-extras [data-xid="oil"] [data-xnot-box]').hidden`));
await dev.click('#cal-extras [data-xid="oil"] [data-xtoggle]'); await sleep(200);
// type a word and press Enter
await dev.eval(`(() => { const i = document.querySelector('#cal-extras [data-xid="mozz"] .cal-extra__not-input'); i.focus(); i.value = "Pasta"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); })()`); await sleep(300);
let st = await localState(dev);
t.check("saved as notWith [\"Pasta\"]", JSON.stringify(st.settings.calories.extras.find(x => x.id === "mozz").notWith) === '["Pasta"]', JSON.stringify(st.settings.calories.extras[0]));
const after = await dev.eval(`(() => { const b = document.querySelector('#cal-extras [data-xid="mozz"] [data-xnot-box]'); return { chips: [...b.querySelectorAll("[data-xnot-del]")].map(x => x.textContent.trim()), sug: [...b.querySelectorAll("[data-xnot-sug]")].map(x => x.dataset.xnotSug), input: b.querySelector(".cal-extra__not-input").value }; })()`);
t.check("a chip; pasta no longer suggested; the box is empty again", after.chips.join() === "Pasta" && !after.sug.includes("Pasta di semola") && after.input === "", JSON.stringify(after));
t.check("the sentence says so", /Not when the meal has Pasta/.test(await txt('#cal-extras [data-xid="mozz"] .cal-extra__when-text')), await txt('#cal-extras [data-xid="mozz"] .cal-extra__when-text'));
await dev.click('#cal-extras [data-xid="mozz"] [data-xnot-sug="Pane comune"]'); await sleep(300);
st = await localState(dev);
t.check("tapping a suggestion adds it", JSON.stringify(st.settings.calories.extras.find(x => x.id === "mozz").notWith) === '["Pasta","Pane comune"]');
const field = await dev.eval(`(() => { const i = document.querySelector('#cal-extras [data-xid="mozz"] .cal-extra__not-input'); const r = i.getBoundingClientRect(), card = i.closest(".cal-extra").getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), fs: parseFloat(getComputedStyle(i).fontSize), name: parseFloat(getComputedStyle(i.closest(".cal-extra").querySelector(".cal-extra__name")).fontSize), inside: r.right <= card.right + 1 }; })()`);
t.check("the box fits the row, text like the other boxes (16px on a phone: no iPhone zoom)", field.w > 120 && field.inside && field.fs === field.name && (W >= 1000 || field.fs >= 16), JSON.stringify(field));
if (SHOTS) { await dev.eval(`document.querySelector('#cal-extras [data-xid="mozz"] [data-xnot-box]').scrollIntoView({ block: "center" })`); await dev.shot(`${SHOTS}/notwith-settings-${tag}.png`); }
await dev.click('#cal-extras [data-xid="mozz"] [data-xnot-del="1"]'); await sleep(300);
st = await localState(dev);
t.check("x removes it", JSON.stringify(st.settings.calories.extras.find(x => x.id === "mozz").notWith) === '["Pasta"]');

t.section("TODAY: the pasta lunch leaves the mozzarella out, and says why");
await dev.tab("calculator"); await sleep(400);
await dev.click("#cc-day-kcal"); await sleep(500);
m = await mozzRow();
t.check("not counted: — and 'left out: lunch had Pasta di semola'", m && m.kcal === "—" && /left out: lunch had Pasta di semola/.test(m.sub), JSON.stringify(m));
if (SHOTS) await dev.shot(`${SHOTS}/notwith-today-${tag}.png`);
await dev.click("#dc-extras"); await sleep(500);
const dxSub = await dev.eval(`(() => { const r = document.querySelector('.dx-row[data-xid="mozz"]'); return r ? r.querySelector(".dx-row__sub").textContent : ""; })()`);
t.check("Today's extras says the same", /left out: lunch had Pasta di semola/.test(dxSub), dxSub);

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
