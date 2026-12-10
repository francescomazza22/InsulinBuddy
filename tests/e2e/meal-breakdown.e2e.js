// A meal's breakdown in Today's calories (2.131.0). Francesco: tap a meal to see what was eaten and the calories of
// everything counted in it. MB_WIDTH (default 390), MB_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.MB_WIDTH || 390), dark = process.env.MB_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const now = new Date(), H = now.getHours() + now.getMinutes() / 60;
if (H < 8.5) { console.log("SKIP: run after 08:30 local time"); process.exit(0); }
const at = (d, h, m = 0) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x.getTime(); };
const history = [{ id: "b1", ts: at(0, 8), mealType: "breakfast", totalCarbs: 75, totalKcal: 473, mealDose: 7, correctionDose: 0, noInsulin: false, ratioLabel: "R", ratioValue: 10, items: [
  { name: "Banana Bread", grams: 80, carbs: 40, kcal: 260 },
  { name: "Nutella", grams: 15, carbs: 9, kcal: 81 },
  { name: "Banana", quantity: 1, unitLabel: "banana", grams: 120, carbs: 25, kcal: 132 },
  { name: "Mystery jam", grams: 10, carbs: 6, kcal: 0 }] }];
const calories = { sex: "male", birthYear: 1985, heightCm: 180, weightKg: 75, lifeFactor: 1.3, eatingOutKcal: null, eatingOutMultiplier: null, extras: [
  { id: "fw", name: "Flat white", unit: "cup", kcalPerUnit: 110, perDay: 1, meals: ["breakfast"], days: [] }] };
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ history, settings: { darkMode: dark, darkModeAuto: false, calories } });
const dev = await openDevice(app, { width: W, height: 1000, mobile: W < 700, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });

t.section(`MEAL BREAKDOWN (${tag})`);
await dev.tab("calculator"); await sleep(400);
await dev.click("#cc-day-kcal"); await sleep(600);
const B = `#dc-meal [data-slot="breakfast"]`;
t.check("breakfast row is tappable and closed", await dev.eval(`(() => { const h = document.querySelector('${B} .dcm-head'); return h.getAttribute("role") === "button" && h.getAttribute("aria-expanded") === "false" && getComputedStyle(document.querySelector('${B} .dcm-detail__in')).visibility === "hidden"; })()`));
t.check("an empty meal isn't tappable", await dev.eval(`!document.querySelector('#dc-meal [data-slot="lunch"] .dcm-head[role=button]')`));
await dev.eval(`document.querySelector('${B} .dcm-head').click()`); await sleep(400);
const items = await dev.eval(`[...document.querySelectorAll('${B} .dcm-item')].map(i => i.querySelector(".dcm-item__name").textContent + "|" + i.querySelector(".dcm-item__kcal").textContent + "|" + i.querySelector(".dcm-item__sub").textContent.replace(/\\s+/g, " ").trim())`);
t.check("opens: every food and the extra, biggest first, with kcal", items.map(x => x.split("|").slice(0, 2).join(" ")).join(", ") === "Banana Bread 260 kcal, Banana 132 kcal, Flat white 110 kcal, Nutella 81 kcal, Mystery jam —", JSON.stringify(items));
t.check("amounts, carbs and share shown with units", items[0].includes("80 g, 40 g carbs") && items[0].includes("% of the meal") && items[1].includes("1 banana (120 g)"), JSON.stringify(items));
t.check("the extra and the food without a figure are labelled", /every-day extra/.test(items[2]) && /no calorie figure/.test(items[4]), JSON.stringify(items));
t.check("sum line: food + extras = meal", /Food 473 kcal \+ extras 110 kcal = 583 kcal/.test(await dev.eval(`document.querySelector('${B} .dcm-detail__sum').textContent`)));
t.check("open state announced", await dev.eval(`document.querySelector('${B} .dcm-head').getAttribute("aria-expanded") === "true" && /hide what was counted/.test(document.querySelector('${B} .dcm-head').getAttribute("aria-label"))`));
await dev.eval(`document.querySelector('#dc-meal [data-split="it"]').click()`); await sleep(300);
t.check("stays open when switching guide", await dev.eval(`document.querySelector('${B}').classList.contains("is-open")`));
const fit = await dev.eval(`(() => { const sh = document.querySelector(".day-kcal-sheet").getBoundingClientRect(); return [...document.querySelectorAll(".day-kcal-sheet .dcm-item")].every(e => e.getBoundingClientRect().right <= sh.right + 1); })()`);
t.check("items fit the sheet", fit);
if (SHOTS) await dev.shot(`${SHOTS}/meal-breakdown-${tag}.png`);
await dev.eval(`document.querySelector('${B} .dcm-head').click()`); await sleep(400);
t.check("tap again closes", await dev.eval(`!document.querySelector('${B}').classList.contains("is-open")`));
t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
