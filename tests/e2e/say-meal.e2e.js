// Say what you ate (2.141.0): a spoken or typed meal turned into his own foods, checked in a sheet, then added like any
// typed food. The dose must be exactly what the same foods typed by hand give. SAY_WIDTH (default 390), SAY_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.SAY_WIDTH || 390), dark = process.env.SAY_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ settings: { darkMode: dark, darkModeAuto: false } });
const dev = await openDevice(app, { width: W, height: 900, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
await dev.tab("calculator"); await sleep(300);
await dev.waitFor(`document.getElementById("cc-food-list").children.length > 1`, 6000);

const vis = sel => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`);
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);
const dose = async () => Number(await txt("#cc-dose-number"));
const say = async text => { await dev.eval(`(() => { const a = document.getElementById("say-text"); a.value = ${JSON.stringify(text)}; a.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(450); };
const rows = () => dev.eval(`[...document.querySelectorAll(".say-row")].map(r => ({ name: (r.querySelector(".say-row__select option:checked, .say-row__name") || {}).textContent, amount: r.querySelector(".say-row__input").value, meta: r.querySelector(".say-row__meta").textContent.trim(), off: r.classList.contains("is-off") }))`);

// The reference: the same foods typed by hand.
async function addTyped(idx, amount) {
  await dev.eval(`document.getElementById("cc-food-list").children[${idx}].click()`); await sleep(150);
  await dev.eval(`(() => { const g = document.getElementById("cc-grams"); g.value = "${amount}"; g.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await dev.click("#cc-add-btn"); await sleep(200);
}
const names = await dev.eval(`[...document.getElementById("cc-food-list").children].map(c => c.textContent)`);
const idxOf = n => names.findIndex(x => x.includes(n));
await addTyped(idxOf("Pane comune"), 60);
await addTyped(idxOf("Banana"), 120);
const typedDose = await dose(), typedCarbs = await txt("#cc-carbs-pill");
await dev.eval(`document.getElementById("cc-clear-all-btn").click()`); await sleep(300);
await dev.eval(`(() => { const d = document.querySelector(".dialog-backdrop .btn--danger, .dialog-backdrop .btn--primary"); if (d) d.click(); })()`); await sleep(300);
t.check("calculator cleared for the spoken meal", (await dev.eval(`document.querySelectorAll("#cc-meal-items .meal-item").length`)) === 0);

t.section(`SAY WHAT YOU ATE (${tag})`);
t.check("the mic button sits beside Browse", await vis("#cc-say-btn"));
await dev.click("#cc-say-btn"); await sleep(400);
t.check("the sheet opens with the box", await vis("#say-text"));
t.check("Add is off while nothing is said", await dev.eval(`document.getElementById("say-add").disabled`));
t.check("no Listen button in this headless browser without speech recognition, or it shows when it has it",
  (await vis("#say-mic")) === (await dev.eval(`!!(window.SpeechRecognition || window.webkitSpeechRecognition)`)));
await say("pane 60 g and a banana and some sushi");
let r = await rows();
t.check("two foods found", r.length === 2 && /Pane comune/.test(r[0].name) && /Banana/.test(r[1].name), JSON.stringify(r));
t.check("pane gets 60 (g)", r[0].amount === "60", r[0].amount);
t.check("carbs shown with their unit", /\d g carbs/.test(r[0].meta), r[0].meta);
t.check("sushi is listed as not in the library, with Search", /sushi/.test(await txt("#say-missing")) && await vis(".say-missing__chip"));
const bananaGrams = r[1].amount;
t.check("a banana (a gram food) without grams gets an amount to fill or last time's", bananaGrams === "" || Number(bananaGrams) > 0, bananaGrams);
if (SHOTS) await dev.shot(`${SHOTS}/say-sheet-${tag}.png`);

// He corrects the banana's amount; the row and the button update, the box keeps focus.
await dev.eval(`(() => { const i = document.querySelectorAll(".say-row__input")[1]; i.focus(); i.value = "120"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
r = await rows();
t.check("banana amount corrected to 120", r[1].amount === "120" && !r[1].off, JSON.stringify(r[1]));
t.check("the amount box kept focus while typing", await dev.eval(`document.activeElement && document.activeElement.classList.contains("say-row__input")`));
t.check("the button counts foods and carbs", /^Add 2 foods, [\d.]+ g carbs$/.test(await txt("#say-add")), await txt("#say-add"));
// Talking on keeps the correction.
await say("pane 60 g and a banana and some sushi, ");
t.check("going on talking keeps his correction", (await rows())[1].amount === "120");

// A bad amount: that row is left out and says why.
await dev.eval(`(() => { const i = document.querySelectorAll(".say-row__input")[0]; i.value = "1/8"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
r = await rows();
t.check("a fraction for a plain food is refused on that row", r[0].off && /recipe/i.test(r[0].meta), JSON.stringify(r[0]));
t.check("the button now adds only the good one", /^Add 1 food,/.test(await txt("#say-add")), await txt("#say-add"));
await dev.eval(`(() => { const i = document.querySelectorAll(".say-row__input")[0]; i.value = "60"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);

await dev.click("#say-add"); await sleep(500);
t.check("the sheet closes", !(await vis("#say-text")));
t.check("two foods in the meal", (await dev.eval(`document.querySelectorAll("#cc-meal-items .meal-item").length`)) === 2);
t.check("the dose is exactly the typed one", (await dose()) === typedDose, `${await dose()} vs ${typedDose}`);
t.check("so are the carbs", (await txt("#cc-carbs-pill")) === typedCarbs, `${await txt("#cc-carbs-pill")} vs ${typedCarbs}`);
t.check("an undo message follows", /Added 2 foods/.test(await dev.eval(`document.body.innerText`)));
if (SHOTS) await dev.shot(`${SHOTS}/say-added-${tag}.png`);

t.section("LEAVE OUT, SEARCH AND THE PICKED STATE");
await dev.click("#cc-say-btn"); await sleep(400);
await say("a banana, pane 40 g");
await dev.eval(`document.querySelector(".say-row__remove").click()`); await sleep(150);
t.check("a food left out disappears", (await rows()).length === 1);
await say("a banana, pane 40 g, ");
t.check("and stays out while talking on", (await rows()).length === 1 && /Pane/.test((await rows())[0].name));
await say("caviale");
await dev.eval(`document.querySelector(".say-missing__chip").click()`); await sleep(400);
t.check("Search closes the sheet and searches for it", !(await vis("#say-text")) && (await dev.eval(`document.getElementById("cc-search").value`)) === "caviale");
await dev.eval(`(() => { const s = document.getElementById("cc-search"); s.value = ""; s.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(200);
await dev.eval(`document.getElementById("cc-food-list").children[0].click()`); await sleep(200);
t.check("with a food picked, the mic makes way like Browse", !(await vis("#cc-say-btn")) && !(await vis("#cc-browse-btn")));

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
