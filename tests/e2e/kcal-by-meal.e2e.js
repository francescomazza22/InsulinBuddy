// Today's calories by meal (2.120.0). Francesco: see today's calories by meal too (breakfast, lunch, dinner, snacks in the
// morning, afternoon and evening) to find where he went over. KM_WIDTH (default 390), KM_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.KM_WIDTH || 390), dark = process.env.KM_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
// Today at fixed local times; skip what would be in the future, so the test works at any hour after 08:30.
const now = new Date(), H = now.getHours() + now.getMinutes() / 60;
if (H < 8.5) { console.log("SKIP: run after 08:30 local time"); process.exit(0); }
const at = (d, h, m = 0) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x.getTime(); };
let n = 0;
const meal = (ts, mealType, name, kcal) => ({ id: `m${++n}`, ts, mealType, items: [{ name, grams: 100, carbs: 20, kcal }], totalCarbs: 20, totalKcal: kcal, mealDose: 2, correctionDose: 0, noInsulin: false, ratioLabel: "R", ratioValue: 10 });
const history = [];
for (let d = -1; d >= -6; d--) history.push(meal(at(d, 8), "breakfast", "Porridge", 400), meal(at(d, 13), "lunch", "Pane", 600), meal(at(d, 20), "dinner", "Pollo", 700));
history.push(meal(at(0, 8), "breakfast", "Porridge", 420), meal(at(0, 8, 20), "snack", "Biscotti", 300));
const calories = { sex: "male", birthYear: 1985, heightCm: 180, weightKg: 75, lifeFactor: 1.3, eatingOutKcal: null, eatingOutMultiplier: null, extras: [
  { id: "fw", name: "Flat white", unit: "cup", kcalPerUnit: 110, perDay: 1, meals: [], days: [] },
  { id: "mozz", name: "Mozzarella", unit: "Porzione", kcalPerUnit: 286, perDay: 1, meals: ["lunch"], days: [] }] };
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ history, settings: { darkMode: dark, darkModeAuto: false, calories } });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 700, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
const rows = () => dev.eval(`[...document.querySelectorAll("#dc-meal .dcm-row[data-slot]")].map(r => ({ slot: r.dataset.slot, kcal: r.querySelector(".dcm-kcal").textContent, sub: r.querySelector(".dcm-sub").textContent.replace(/\\s+/g, " ").trim(), over: r.classList.contains("is-over"), mark: !!r.querySelector(".dcm-usual") }))`);

t.section(`BY MEAL (${tag})`);
await dev.tab("calculator"); await sleep(400);
await dev.click("#cc-day-kcal"); await sleep(600);
t.check("opens on By meal, with a By kind switch", await dev.eval(`!document.getElementById("dc-meal").hidden && document.getElementById("dc-kind").hidden && document.querySelector('[data-dcview="meal"]').classList.contains("is-active")`));
let r = await rows();
const by = s => r.find(x => x.slot === s) || {};
t.check("breakfast, morning snack, lunch and dinner are listed (no empty afternoon/evening snack rows)", r.map(x => x.slot).join() === "breakfast,snack-morning,lunch,dinner", JSON.stringify(r.map(x => x.slot)));
// 2.121.0: each meal also has its ideal, a share of what's needed today (UK guide: breakfast 20%, snacks 5/10/5%, lunch and dinner 30%)
const need = await dev.eval(`(() => { const m = document.querySelector(".dc-head__sub").textContent.match(/of ([\\d,]+) needed/); return m ? Number(m[1].replace(/,/g, "")) : null; })()`);
const fmt = v => Math.round(v).toLocaleString("en-GB");
const idealOf = (sl, split) => Math.round(need * ({ uk: { breakfast: 0.2, "snack-morning": 0.05, lunch: 0.3, dinner: 0.3 }, it: { breakfast: 0.2, "snack-morning": 0.05, lunch: 0.4, dinner: 0.3 } }[split][sl]));
t.check("breakfast 420 kcal with its ideal (20% of the need) and usual 400", need > 1000 && by("breakfast").kcal === "420 kcal" && by("breakfast").sub.includes(`ideal ${fmt(idealOf("breakfast", "uk"))} · usual 400`), JSON.stringify({ need, b: by("breakfast") }));
const snackOver = 300 - idealOf("snack-morning", "uk");
t.check("the morning snack is over its ideal (5%): amber, +N vs ideal", by("snack-morning").over && by("snack-morning").sub.includes(`+${fmt(snackOver)} vs ideal`) && /Biscotti/.test(by("snack-morning").sub), JSON.stringify(by("snack-morning")));
t.check("each main meal's bar has the ideal band", await dev.eval(`["breakfast","lunch","dinner"].every(s => document.querySelector('#dc-meal [data-slot="' + s + '"] .dcm-ideal'))`));
t.check("lunch not eaten yet: nothing yet, its ideal (30%) and usual 886 (with the mozzarella)", by("lunch").kcal === "—" && /nothing yet/.test(by("lunch").sub) && by("lunch").sub.includes(`ideal ${fmt(idealOf("lunch", "uk"))} · usual 886`) && by("lunch").mark, JSON.stringify(by("lunch")));
await dev.eval(`document.querySelector('#dc-meal [data-split="it"]').click()`); await sleep(300);
r = await rows();
t.check("the Italian guide puts lunch at 40%", by("lunch").sub.includes(`ideal ${fmt(idealOf("lunch", "it"))}`) && (await dev.eval(`document.querySelector('#dc-meal [data-split="it"]').getAttribute("aria-checked")`)) === "true", JSON.stringify(by("lunch")));
t.check("and it is saved", (await dev.eval(`JSON.parse(localStorage.getItem("insulinBuddy.v2")).settings.calories.mealSplit`)) === "it");
await dev.eval(`document.querySelector('#dc-meal [data-split="uk"]').click()`); await sleep(300);
r = await rows();
t.check("every-day extras apart (Flat white)", /Flat white/.test(await dev.eval(`document.querySelector(".dcm-row--aside") ? document.querySelector(".dcm-row--aside").textContent : ""`)));
if (SHOTS) await dev.shot(`${SHOTS}/kcal-by-meal-${tag}.png`);
await dev.eval(`document.querySelector('[data-dcview="kind"]').click()`); await sleep(200);
t.check("By kind shows the old sections", await dev.eval(`document.getElementById("dc-meal").hidden && !document.getElementById("dc-kind").hidden && [...document.querySelectorAll("#dc-kind .dc-section__title")].map(x => x.textContent).join("|").startsWith("Food")`));
await dev.eval(`document.getElementById("dc-close").click()`); await sleep(400);
await dev.click("#cc-day-kcal"); await sleep(500);
t.check("the choice is remembered", await dev.eval(`document.getElementById("dc-meal").hidden && !document.getElementById("dc-kind").hidden`));
const fit = await dev.eval(`(() => { const sh = document.querySelector(".day-kcal-sheet").getBoundingClientRect(); return [...document.querySelectorAll(".day-kcal-sheet .dcm-row, .day-kcal-sheet .dc-view")].every(e => e.getBoundingClientRect().right <= sh.right + 1); })()`);
t.check("rows fit the sheet", fit);
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
