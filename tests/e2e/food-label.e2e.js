// Add from a label (2.143.0). The dose must be the one any other food with the same carbs gives.
// LABEL_WIDTH (default 390), LABEL_DARK=1, SHOTS=<dir>.
import { startApp, openDevice, makeChecker, seedLocal } from "./harness.js";
import { FOODS_JS, stateBlob, localState } from "./helpers.js";

const DIR = new URL("../..", import.meta.url).pathname;
const t = makeChecker();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
const W = Number(process.env.LABEL_WIDTH || 390), dark = process.env.LABEL_DARK === "1";
const tag = `${W}${dark ? "-dark" : ""}`;
const app = await startApp(DIR, null, { "foods_data.js": FOODS_JS, "manifest.json": "{}" });
const blob = stateBlob({ settings: { darkMode: dark, darkModeAuto: false } });
const dev = await openDevice(app, { width: W, height: 844, mobile: W < 1000, dark, inject: `if (!localStorage.getItem("insulinBuddy.v2")) { ${seedLocal(blob)} }`, wait: 1500 });
await dev.tab("calculator"); await sleep(300);
await dev.waitFor(`document.getElementById("cc-food-list").children.length > 1`, 6000);
const vis = sel => dev.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`);
const txt = sel => dev.eval(`((document.querySelector(${JSON.stringify(sel)}) || {}).textContent || "").replace(/\\s+/g, " ").trim()`);
const set = async (sel, v) => { await dev.eval(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(60); };
const items = () => dev.eval(`document.querySelectorAll("#cc-meal-items .meal-item").length`);
const clear = async () => { await dev.eval(`document.getElementById("cc-clear-all-btn").click()`); await sleep(300); await dev.eval(`(() => { const d = document.querySelector(".dialog-backdrop .btn--danger, .dialog-backdrop .btn--primary"); if (d) d.click(); })()`); await sleep(300); };

// Reference: 60 g of Pane comune = 39 g carbs.
await dev.eval(`[...document.getElementById("cc-food-list").children].find(c => /Pane/.test(c.textContent)).click()`); await sleep(200);
t.check("the label line makes way once a food is picked", !(await vis("#cc-label-btn")));
await set("#cc-grams", "60"); await dev.click("#cc-add-btn"); await sleep(300);
const refDose = await txt("#cc-dose-number");
t.check("the reference has a dose", Number(refDose) > 0, refDose);
await clear();

t.section(`ADD FROM A LABEL (${tag})`);
t.check("Add from a label sits under the search", await vis("#cc-label-btn"));
if (SHOTS) await dev.shot(`${SHOTS}/label-calc-${tag}.png`);
await set("#cc-search", "Chicken sandwich"); await sleep(250);
await dev.click("#cc-label-btn"); await sleep(450);
t.check("the searched name is filled in", (await dev.eval(`document.getElementById("lb-name").value`)) === "Chicken sandwich");
t.check("Add is off until the carbs are typed", await dev.eval(`document.getElementById("lb-add").disabled`));
await set("#lb-carbs", "39"); await set("#lb-kcal", "1765"); await set("#lb-weight", "187");
t.check("kJ typed as kcal is pointed out", /kJ/.test(await txt("#lb-result")), await txt("#lb-result"));
await set("#lb-kcal", "421"); await set("#lb-protein", "22"); await set("#lb-fat", "19"); await set("#lb-salt", "1,8");
t.check("the button says the carbs", (await txt("#lb-add")) === "Add 39 g carbs", await txt("#lb-add"));
t.check("no sideways overflow in the sheet", await dev.eval(`(() => { const s = document.querySelector(".label-sheet"); return s.scrollWidth <= s.clientWidth + 1; })()`));
if (SHOTS) { await sleep(300); await dev.shot(`${SHOTS}/label-sheet-${tag}.png`); }
await dev.eval(`document.querySelector('#lb-chips [data-portion="1/2"]').click()`); await sleep(100);
t.check("half the pack is half the carbs", (await txt("#lb-add")) === "Add 19.5 g carbs", await txt("#lb-add"));
await dev.eval(`document.querySelector('#lb-chips [data-portion="1"]').click()`); await sleep(100);
await set("#lb-carbs", "390");
t.check("more carbs than the pack weighs is refused", (await dev.eval(`document.getElementById("lb-add").disabled`)) && /weighs/.test(await txt("#lb-result")));
await set("#lb-carbs", "39");
await dev.click("#lb-add"); await sleep(500);
t.check("one food in the meal, search cleared", (await items()) === 1 && (await dev.eval(`document.getElementById("cc-search").value`)) === "");
t.check("same dose as the same carbs of any food", (await txt("#cc-dose-number")) === refDose, `${await txt("#cc-dose-number")} vs ${refDose}`);
if (SHOTS) await dev.shot(`${SHOTS}/label-added-${tag}.png`);
await dev.click("#cc-log-btn"); await sleep(600);
let st = await localState(dev);
const it = st.history[0] && st.history[0].items[0];
t.check("logged as it is", it && it.name === "Chicken sandwich" && it.refType === "quick" && it.quantity === 1 && it.unitLabel === "pack" && Math.abs(st.history[0].totalCarbs - 39) < 0.05, JSON.stringify(it));
t.check("protein, fat and salt stay with it", it && it.per100 && Math.abs(it.per100.protein * 1.87 - 22) < 0.02 && Math.abs(it.per100.salt * 1.87 - 1.8) < 0.02, JSON.stringify(it && it.per100));
t.check("the Library is untouched", st.library.length === 2);

t.section("PER 100 G, AND SAVED TO THE LIBRARY");
await dev.tab("calculator"); await sleep(400);
await dev.click("#cc-label-btn"); await sleep(450);
await dev.eval(`document.querySelector('[data-basis="100g"]').click()`);
await set("#lb-carbs", "20");
t.check("per 100 g asks for the pack's weight", /weight/.test(await txt("#lb-result")) && (await dev.eval(`document.getElementById("lb-add").disabled`)));
await set("#lb-weight", "195");
t.check("20 g per 100 g in 195 g is 39 g", (await txt("#lb-add")) === "Add 39 g carbs", await txt("#lb-add"));
await dev.eval(`document.getElementById("lb-save").click()`); await sleep(100);
t.check("saving needs a name", /name/.test(await txt("#lb-result")));
await set("#lb-name", "banana");
t.check("a name already in the Library is refused", /already/.test(await txt("#lb-result")));
await set("#lb-name", "Tuna wrap");
await dev.click("#lb-add"); await sleep(500);
st = await localState(dev);
const f = st.library.find(x => x.name === "Tuna wrap");
t.check("saved as a pack from the label", f && f.source === "label" && f.category === "bought" && f.unitLabel === "pack" && f.gramsPerUnit === 195 && f.carbs === 20, JSON.stringify(f));
t.check("same dose again", (await txt("#cc-dose-number")) === refDose);
await dev.eval(`[...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Undo").click()`); await sleep(300);
t.check("Undo takes it out of the meal", (await items()) === 0);

t.section("FINDING IT AGAIN (2.144.0)");
await set("#cc-search", "shop"); await sleep(300);
t.check("typing 'shop' lists just the shop-bought food, marked so", (await dev.eval(`document.getElementById("cc-food-list").children.length`)) === 1 && /Tuna wrap/.test(await txt("#cc-food-list")) && /Shop-bought/.test(await txt("#cc-food-list")), await txt("#cc-food-list"));
if (SHOTS) await dev.shot(`${SHOTS}/bought-calc-${tag}.png`);
await dev.click("#cc-browse-btn"); await sleep(400);
await set("#browse-search", "shop"); await sleep(200);
t.check("the same in Browse", (await dev.eval(`document.querySelectorAll(".browse-item").length`)) === 1 && /Shop-bought/.test(await txt("#browse-list")));
await dev.eval(`document.getElementById("browse-manage").click()`); await sleep(600);
await dev.eval(`(() => { const s = document.getElementById("lib-cat-filter"); s.value = "bought"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
t.check("the Library's Category filter has it", (await dev.eval(`document.querySelectorAll("#lib-foods-list .lib-item, .lib-list .lib-item").length`)) === 1 && /Tuna wrap/.test(await dev.eval(`[...document.querySelectorAll(".lib-item")].map(x => x.textContent).join()`)));
if (SHOTS) await dev.shot(`${SHOTS}/bought-library-${tag}.png`);
await dev.eval(`document.querySelector('.lib-item [data-act="edit"]').click()`); await sleep(400);
t.check("the food sheet has Shop-bought picked", await dev.eval(`document.querySelector('.fd-cat[data-cat="bought"]').getAttribute("aria-checked") === "true"`));

t.check("no JS errors", (await dev.eval("window.__errs.length")) === 0 && dev.errors.length === 0, (await dev.eval("window.__errs")).join(" | "));
dev.close(); await app.close();
process.exit(t.summary() ? 0 : 1);
